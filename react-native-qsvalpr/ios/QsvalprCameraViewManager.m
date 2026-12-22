#import <React/RCTViewManager.h>
#import "QsvalprCameraView.h"

// The React Native view manager for the live camera (QsvalprCameraView).
@interface QsvalprCameraViewManager : RCTViewManager
@end

@implementation QsvalprCameraViewManager

RCT_EXPORT_MODULE(QsvalprCameraView)

- (UIView *)view {
  return [[QsvalprCameraView alloc] initWithFrame:CGRectZero];
}

RCT_EXPORT_VIEW_PROPERTY(handle, NSInteger)
RCT_EXPORT_VIEW_PROPERTY(active, BOOL)
RCT_EXPORT_VIEW_PROPERTY(settings, NSDictionary)
RCT_EXPORT_VIEW_PROPERTY(onResult, RCTDirectEventBlock)
RCT_EXPORT_VIEW_PROPERTY(onError, RCTDirectEventBlock)

+ (BOOL)requiresMainQueueSetup {
  return YES;
}

@end
