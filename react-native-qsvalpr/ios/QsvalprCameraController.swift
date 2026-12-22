import ALPRSDK
import AVFoundation
import Foundation
import UIKit

/// The live camera's work, without React Native types: the back camera, one frame at a time to the SDK, and the
/// results sent back on the main queue. The Objective-C view (QsvalprCameraView) owns it and forwards the props.
@objc(QsvalprCameraController)
public final class QsvalprCameraController: NSObject {
    /// A result for each frame that was read (the result map, as recognizePhoto returns it).
    @objc public var onResult: ((NSDictionary) -> Void)?
    /// A failure, as { message }.
    @objc public var onError: ((NSDictionary) -> Void)?

    private let session = AVCaptureSession()
    private let output = AVCaptureVideoDataOutput()
    private let sink = FrameSink()
    private let analysisQueue = DispatchQueue(label: "qsvalpr.camera.analysis", qos: .userInitiated)
    private var previewLayer: AVCaptureVideoPreviewLayer?
    private var configured = false
    private var busy = false          // only touched on analysisQueue
    private var handle = 0
    private var settings: NSDictionary = [:]
    private var orientationObserver: NSObjectProtocol?

    @objc public override init() {
        super.init()
        sink.handler = { [weak self] buffer in self?.process(buffer) }
    }

    /// Puts the preview into `view`. Call once, when the view is created.
    @objc(attachToView:) public func attach(to view: UIView) {
        let layer = AVCaptureVideoPreviewLayer(session: session)
        layer.videoGravity = .resizeAspectFill
        view.layer.addSublayer(layer)
        previewLayer = layer
    }

    /// Sizes the preview to the view's bounds.
    @objc(layoutWithBounds:) public func layout(bounds: CGRect) {
        previewLayer?.frame = bounds
    }

    /// Starts the camera for `handle` when `running` is true, and stops it otherwise.
    @objc public func setRunning(_ running: Bool, handle: Int, settings: NSDictionary?) {
        self.handle = handle
        self.settings = settings ?? [:]
        QsvalprOrientation.setLandscape(running)
        if running {
            start()
        } else {
            stop()
        }
    }

    private func start() {
        guard !session.isRunning else { return }
        AVCaptureDevice.requestAccess(for: .video) { granted in
            DispatchQueue.main.async {
                guard granted else {
                    self.fail("Camera permission is needed for the live view.")
                    return
                }
                self.configureIfNeeded()
                self.trackOrientation()
                let session = self.session
                DispatchQueue.global(qos: .userInitiated).async { session.startRunning() }
            }
        }
    }

    private func stop() {
        if let observer = orientationObserver {
            NotificationCenter.default.removeObserver(observer)
            orientationObserver = nil
        }
        if session.isRunning {
            let session = self.session
            DispatchQueue.global(qos: .userInitiated).async { session.stopRunning() }
        }
    }

    private func configureIfNeeded() {
        if configured { return }
        guard let device = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back),
              let input = try? AVCaptureDeviceInput(device: device) else {
            fail("The camera is not available on this device.")
            return
        }
        session.beginConfiguration()
        session.sessionPreset = session.canSetSessionPreset(.hd1280x720) ? .hd1280x720 : .high
        if session.canAddInput(input) { session.addInput(input) }
        output.videoSettings = [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA]
        output.alwaysDiscardsLateVideoFrames = true
        output.setSampleBufferDelegate(sink, queue: analysisQueue)
        if session.canAddOutput(output) { session.addOutput(output) }
        session.commitConfiguration()
        configured = true
    }

    /// Keeps the frames upright as the device turns: the connection's orientation follows the device.
    private func trackOrientation() {
        UIDevice.current.beginGeneratingDeviceOrientationNotifications()
        applyOrientation()
        if orientationObserver == nil {
            orientationObserver = NotificationCenter.default.addObserver(
                forName: UIDevice.orientationDidChangeNotification, object: nil, queue: .main) { [weak self] _ in
                self?.applyOrientation()
            }
        }
    }

    private func applyOrientation() {
        let orientation: AVCaptureVideoOrientation
        switch UIDevice.current.orientation {
        case .landscapeLeft: orientation = .landscapeRight
        case .landscapeRight: orientation = .landscapeLeft
        case .portraitUpsideDown: orientation = .portraitUpsideDown
        default: orientation = .portrait
        }
        if let connection = output.connection(with: .video), connection.isVideoOrientationSupported {
            connection.videoOrientation = orientation
        }
        previewLayer?.connection?.videoOrientation = orientation
    }

    /// Runs on analysisQueue. A frame that arrives while another is being read is dropped.
    private func process(_ buffer: CMSampleBuffer) {
        if busy { return }
        busy = true
        defer { busy = false }
        guard let pixels = CMSampleBufferGetImageBuffer(buffer), let image = Self.cgImage(from: pixels) else { return }
        guard let alpr = QsvalprRegistry.get(handle) else {
            fail("The engine was closed.")
            return
        }
        do {
            let found = try alpr.recognize(image,
                                           options: QsvalprBackend.options(settings),
                                           thresholds: QsvalprBackend.thresholds(settings),
                                           region: QsvalprBackend.region(settings))
            let payload = QsvalprBackend.resultMap(found) as NSDictionary
            DispatchQueue.main.async { self.onResult?(payload) }
        } catch {
            fail(error.localizedDescription)
        }
    }

    /// The pixel buffer as a CGImage. The connection has already turned the frame upright.
    private static func cgImage(from pixels: CVPixelBuffer) -> CGImage? {
        CVPixelBufferLockBaseAddress(pixels, .readOnly)
        defer { CVPixelBufferUnlockBaseAddress(pixels, .readOnly) }
        guard let base = CVPixelBufferGetBaseAddress(pixels) else { return nil }
        let context = CGContext(
            data: base,
            width: CVPixelBufferGetWidth(pixels),
            height: CVPixelBufferGetHeight(pixels),
            bitsPerComponent: 8,
            bytesPerRow: CVPixelBufferGetBytesPerRow(pixels),
            space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGBitmapInfo.byteOrder32Little.rawValue | CGImageAlphaInfo.noneSkipFirst.rawValue)
        return context?.makeImage()
    }

    private func fail(_ message: String) {
        DispatchQueue.main.async { self.onError?(["message": message] as NSDictionary) }
    }
}

/// Receives the camera's frames on the analysis queue and hands them to the controller.
private final class FrameSink: NSObject, AVCaptureVideoDataOutputSampleBufferDelegate {
    var handler: ((CMSampleBuffer) -> Void)?

    func captureOutput(_ output: AVCaptureOutput, didOutput sampleBuffer: CMSampleBuffer,
                       from connection: AVCaptureConnection) {
        handler?(sampleBuffer)
    }
}
