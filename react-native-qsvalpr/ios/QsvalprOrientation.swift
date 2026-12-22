import UIKit

/// Turns the app to landscape while the live camera runs, and back to portrait when it stops (as on Android). The app
/// delegate reports `mask` to UIKit (application(_:supportedInterfaceOrientationsFor:)); the Info.plist must allow
/// landscape too.
public enum QsvalprOrientation {
    /// The orientations the app allows right now.
    public private(set) static var mask: UIInterfaceOrientationMask = .portrait

    public static func setLandscape(_ landscape: Bool) {
        mask = landscape ? .landscape : .portrait
        DispatchQueue.main.async {
            guard #available(iOS 16.0, *) else { return }
            for scene in UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }) {
                scene.requestGeometryUpdate(.iOS(interfaceOrientations: mask)) { _ in }
                for window in scene.windows {
                    window.rootViewController?.setNeedsUpdateOfSupportedInterfaceOrientations()
                }
            }
        }
    }
}
