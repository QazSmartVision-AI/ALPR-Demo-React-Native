import ALPRSDK
import Foundation
import UIKit

/// The engines by handle, shared by the module and the live camera view.
enum QsvalprRegistry {
    private static let lock = NSLock()
    private static var engines: [Int: ALPR] = [:]

    static func get(_ handle: Int) -> ALPR? {
        lock.lock()
        defer { lock.unlock() }
        return engines[handle]
    }

    static func put(_ handle: Int, _ alpr: ALPR) {
        lock.lock()
        defer { lock.unlock() }
        engines[handle] = alpr
    }

    static func remove(_ handle: Int) {
        lock.lock()
        defer { lock.unlock() }
        engines[handle] = nil
    }
}

/// Errors the bridge reports for a call that cannot run.
enum QsvalprBridgeError: Error {
    case closed
}

/// The ALPR SDK behind the React Native module: engines by handle, and photo recognition. Calls run on one serial
/// queue; the resolve and reject blocks are called from there.
@objc(QsvalprBackend)
public final class QsvalprBackend: NSObject {
    private let queue = DispatchQueue(label: "qsvalpr.engine", qos: .userInitiated)
    private var nextHandle = 1

    @objc public func create(license: String, threads: Int,
                             resolve: @escaping (Any?) -> Void,
                             reject: @escaping (String, String) -> Void) {
        queue.async {
            do {
                let alpr = try ALPR(threads: max(1, threads), license: license)
                let handle = self.nextHandle
                self.nextHandle += 1
                QsvalprRegistry.put(handle, alpr)
                resolve(NSNumber(value: handle))
            } catch {
                Self.fail(error, reject)
            }
        }
    }

    @objc public func close(handle: Int,
                            resolve: @escaping (Any?) -> Void,
                            reject: @escaping (String, String) -> Void) {
        queue.async {
            QsvalprRegistry.remove(handle)
            resolve(nil)
        }
    }

    /// Recognizes the photo at `path` (a file path, or a file:// URL). EXIF orientation is applied by the SDK.
    @objc public func recognizePhoto(handle: Int, path: String, settings: NSDictionary,
                                     resolve: @escaping (Any?) -> Void,
                                     reject: @escaping (String, String) -> Void) {
        queue.async {
            do {
                guard let alpr = QsvalprRegistry.get(handle) else { throw QsvalprBridgeError.closed }
                let filePath = path.hasPrefix("file://") ? (URL(string: path)?.path ?? path) : path
                guard let image = UIImage(contentsOfFile: filePath) else { throw ALPRError.invalidImage }
                let found = try alpr.recognize(image,
                                               options: Self.options(settings),
                                               thresholds: Self.thresholds(settings),
                                               region: Self.region(settings))
                resolve(Self.resultMap(found))
            } catch {
                Self.fail(error, reject)
            }
        }
    }

    // MARK: - Settings from JS

    static func options(_ s: NSDictionary) -> AlprOptions {
        AlprOptions(
            color: bool(s, "color", false),
            makeModel: bool(s, "makeModel", false),
            bodyStyle: bool(s, "bodyStyle", false),
            country: bool(s, "country", false),
            plateScope: bool(s, "inVehicleOnly", false) ? .inVehicle : .any)
    }

    static func thresholds(_ s: NSDictionary) -> AlprThresholds {
        AlprThresholds(score: Float(double(s, "score", 0.5)),
                       minRecognitionScore: double(s, "minRecognitionScore", 0.1))
    }

    static func region(_ s: NSDictionary) -> AlprRegion? {
        guard let r = s["region"] as? NSDictionary else { return nil }
        return AlprRegion(left: Float(double(r, "left", 0)), top: Float(double(r, "top", 0)),
                          right: Float(double(r, "right", 1)), bottom: Float(double(r, "bottom", 1)))
    }

    private static func bool(_ d: NSDictionary, _ key: String, _ fallback: Bool) -> Bool {
        (d[key] as? NSNumber)?.boolValue ?? fallback
    }

    private static func double(_ d: NSDictionary, _ key: String, _ fallback: Double) -> Double {
        (d[key] as? NSNumber)?.doubleValue ?? fallback
    }

    // MARK: - Result to JS

    static func resultMap(_ found: AlprResult) -> [String: Any] {
        [
            "width": found.width,
            "height": found.height,
            "processingMs": found.processingMs,
            "vehicles": found.vehicles.map { v -> [String: Any] in
                [
                    "bounds": box(v.bbox),
                    "score": Double(v.score),
                    "color": label(v.color),
                    "makeModel": label(v.makeModel),
                    "bodyStyle": label(v.bodyStyle),
                ]
            },
            "plates": found.plates.map { p -> [String: Any] in
                var m: [String: Any] = [
                    "bounds": box(p.bbox),
                    "score": Double(p.score),
                    "text": p.text,
                    "recognitionScore": p.recognitionScore,
                    "needsReview": p.needsReview,
                    "country": p.country ?? NSNull(),
                    "region": p.region ?? NSNull(),
                ]
                if let mean = p.meanCharScore { m["meanCharScore"] = Double(mean) }
                if let lowest = p.minCharScore { m["minCharScore"] = Double(lowest) }
                if let origin = p.origin { m["originScore"] = Double(origin.score) }
                return m
            },
        ]
    }

    private static func box(_ b: Box) -> [String: Any] {
        ["left": b.left, "top": b.top, "right": b.right, "bottom": b.bottom]
    }

    private static func label(_ c: Classification?) -> Any {
        guard let c else { return NSNull() }
        return [
            "label": c.label,
            "score": Double(c.score),
            "make": c.make ?? NSNull(),
            "model": c.model ?? NSNull(),
        ] as [String: Any]
    }

    /// Reports an error to JS with the code the TypeScript side expects.
    private static func fail(_ error: Error, _ reject: (String, String) -> Void) {
        if let e = error as? ALPRError {
            switch e {
            case .license(let message): reject("license", message)
            case .invalidThreshold(let message), .invalidRegion(let message): reject("invalid_argument", message)
            case .invalidImage: reject("invalid_argument", "The image could not be read.")
            case .engineUnavailable(let message), .recognitionFailed(let message): reject("engine", message)
            @unknown default: reject("engine", e.localizedDescription)
            }
        } else if case QsvalprBridgeError.closed = error {
            reject("engine", "The engine was closed.")
        } else {
            reject("engine", error.localizedDescription)
        }
    }
}
