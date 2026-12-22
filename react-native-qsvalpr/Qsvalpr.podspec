require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name         = "Qsvalpr"
  s.version      = package["version"]
  s.summary      = package["description"]
  s.homepage     = package["homepage"]
  s.license      = { :type => "Proprietary", :text => "See the QazSmartVision.AI license terms." }
  s.authors      = package["author"]

  s.platforms    = { :ios => "16.0" }
  s.source       = { :git => "https://github.com/QazSmartVision-AI/ALPR-Demo-React-Native.git", :tag => "v#{s.version}" }

  s.source_files = "ios/*.{h,m,mm,swift}"
  s.private_header_files = "ios/Qsvalpr.h"

  # The prebuilt ALPR SDK (qsvalpr.xcframework) ships inside this package.
  s.vendored_frameworks = "ios/Frameworks/ALPRSDK.xcframework"
  s.pod_target_xcconfig = { "DEFINES_MODULE" => "YES" }

  install_modules_dependencies(s)
end
