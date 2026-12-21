package ai.qazsmartvision.qsvalpr

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.facebook.react.uimanager.ViewManager

class QsvalprPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
    if (name == QsvalprModule.NAME) QsvalprModule(reactContext) else null

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    listOf(QsvalprCameraViewManager(reactContext))

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    mapOf(
      QsvalprModule.NAME to ReactModuleInfo(
        QsvalprModule.NAME, QsvalprModule.NAME,
        false, false, false, true,
      )
    )
  }
}
