#import <UIKit/UIKit.h>
#import <React/RCTComponent.h>

// The live camera view (iOS). Props: handle (the engine), active, settings. Events: onResult, onError.
@interface QsvalprCameraView : UIView

@property (nonatomic, assign) NSInteger handle;
@property (nonatomic, assign) BOOL active;
@property (nonatomic, copy) NSDictionary *settings;
@property (nonatomic, copy) RCTDirectEventBlock onResult;
@property (nonatomic, copy) RCTDirectEventBlock onError;

@end
