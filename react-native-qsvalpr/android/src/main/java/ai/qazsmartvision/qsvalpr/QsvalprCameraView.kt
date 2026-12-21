package ai.qazsmartvision.qsvalpr

import ai.qazsmartvision.alprsdk.YuvFrame
import android.content.pm.ActivityInfo
import android.util.Size
import android.view.View.MeasureSpec
import android.widget.FrameLayout
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.LifecycleRegistry
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableMap
import com.facebook.react.common.MapBuilder
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.annotations.ReactProp
import com.facebook.react.uimanager.events.Event
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * The live camera. It shows the back camera and sends each YUV frame to the SDK one at a time; frames that arrive
 * while one is being read are dropped. Results go to JS as `onResult` events (the result map, as recognizePhoto
 * returns it), and failures as `onError`.
 */
class QsvalprCameraView(private val reactCtx: ThemedReactContext) : FrameLayout(reactCtx), LifecycleOwner {
    // TextureView, not the default SurfaceView: a SurfaceView inside React Native's view tree draws behind it (black).
    private val previewView = PreviewView(reactCtx).apply {
        scaleType = PreviewView.ScaleType.FILL_CENTER
        implementationMode = PreviewView.ImplementationMode.COMPATIBLE
    }
    private val registry = LifecycleRegistry(this)
    private val analysisExecutor: ExecutorService = Executors.newSingleThreadExecutor()
    private var provider: ProcessCameraProvider? = null
    private var handle = 0
    private var active = true
    private var settings: ReadableMap = Arguments.createMap()
    private var bound = false
    // The activity's orientation before the camera locked it to landscape, restored when the camera stops.
    private var savedOrientation: Int? = null

    init {
        addView(previewView, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
        registry.currentState = Lifecycle.State.CREATED
    }

    override val lifecycle: Lifecycle get() = registry

    // React Native only lays out the shadow tree, so the PreviewView stays 0x0 and CameraX never gets a surface
    // (the session times out and the preview stays black). Measure and lay it out whenever a layout is requested.
    private val measureAndLayout = Runnable {
        previewView.measure(
            MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY),
            MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY),
        )
        previewView.layout(0, 0, width, height)
    }

    override fun requestLayout() {
        super.requestLayout()
        post(measureAndLayout)
    }

    fun setHandle(value: Int) {
        handle = value
    }

    fun setActive(value: Boolean) {
        active = value
    }

    fun setSettings(value: ReadableMap?) {
        settings = value ?: Arguments.createMap()
    }

    /** Called after each prop update: starts the camera when the view is active and has an engine. */
    fun start() {
        post(measureAndLayout)
        if (!active || handle == 0) {
            stop()
            return
        }
        lockLandscape()
        if (bound) return
        registry.currentState = Lifecycle.State.RESUMED
        ProcessCameraProvider.getInstance(context).addListener({
            provider = ProcessCameraProvider.getInstance(context).get()
            bind()
        }, ContextCompat.getMainExecutor(context))
    }

    private fun bind() {
        val cameraProvider = provider ?: return
        cameraProvider.unbindAll()
        val preview = Preview.Builder().build().also { it.setSurfaceProvider(previewView.surfaceProvider) }
        val analysis = ImageAnalysis.Builder()
            .setTargetResolution(Size(1280, 720))
            .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
            .setOutputImageFormat(ImageAnalysis.OUTPUT_IMAGE_FORMAT_YUV_420_888)
            .build()
        analysis.setAnalyzer(analysisExecutor) { frame -> analyze(frame) }
        cameraProvider.bindToLifecycle(this, CameraSelector.DEFAULT_BACK_CAMERA, preview, analysis)
        bound = true
    }

    private fun stop() {
        unlockOrientation()
        if (!bound) return
        provider?.unbindAll()
        bound = false
        registry.currentState = Lifecycle.State.CREATED
    }

    /** The live camera is landscape, as in the Flutter and native demos. The preview and frames turn with it. */
    private fun lockLandscape() {
        val activity = reactCtx.currentActivity ?: return
        if (savedOrientation == null) savedOrientation = activity.requestedOrientation
        activity.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
    }

    private fun unlockOrientation() {
        val saved = savedOrientation ?: return
        reactCtx.currentActivity?.requestedOrientation = saved
        savedOrientation = null
    }

    private fun analyze(frame: ImageProxy) {
        try {
            val alpr = QsvalprEngines.get(handle)
            val result = alpr.recognizeYuv420(
                frame.toYuvFrame(),
                rotation = frame.imageInfo.rotationDegrees,
                options = QsvalprEngines.options(settings),
                thresholds = QsvalprEngines.thresholds(settings),
                region = QsvalprEngines.region(settings),
            )
            dispatch("onResult", QsvalprEngines.toMap(result))
        } catch (e: Exception) {
            dispatch("onError", Arguments.createMap().apply { putString("message", e.message ?: e.toString()) })
        } finally {
            frame.close()
        }
    }

    private fun dispatch(name: String, payload: WritableMap) {
        val dispatcher = UIManagerHelper.getEventDispatcherForReactTag(reactCtx, id) ?: return
        dispatcher.dispatchEvent(OnCameraEvent(UIManagerHelper.getSurfaceId(this), id, name, payload))
    }

    /** Stops the camera and the analyser. Called when React Native drops the view. */
    fun release() {
        stop()
        unlockOrientation()
        registry.currentState = Lifecycle.State.DESTROYED
        analysisExecutor.shutdown()
    }
}

/** The Y, U and V planes of a CameraX frame, with their strides, as the SDK reads them. */
internal fun ImageProxy.toYuvFrame(): YuvFrame {
    fun bytes(plane: ImageProxy.PlaneProxy): ByteArray {
        val buffer = plane.buffer
        buffer.rewind()
        return ByteArray(buffer.remaining()).also { buffer.get(it) }
    }
    val y = planes[0]
    val u = planes[1]
    val v = planes[2]
    return YuvFrame(
        width = width,
        height = height,
        y = bytes(y), yRowStride = y.rowStride,
        u = bytes(u), uRowStride = u.rowStride, uPixelStride = u.pixelStride,
        v = bytes(v), vRowStride = v.rowStride, vPixelStride = v.pixelStride,
    )
}

/** The "onResult" and "onError" events, dispatched through the New Architecture EventDispatcher. */
private class OnCameraEvent(surfaceId: Int, viewId: Int, private val name: String, private val payload: WritableMap) :
    Event<OnCameraEvent>(surfaceId, viewId) {
    override fun getEventName() = name
    override fun getEventData(): WritableMap = payload
}

class QsvalprCameraViewManager(private val reactContext: com.facebook.react.bridge.ReactApplicationContext) :
    SimpleViewManager<QsvalprCameraView>() {

    override fun getName() = "QsvalprCameraView"

    override fun createViewInstance(context: ThemedReactContext) = QsvalprCameraView(context)

    override fun onAfterUpdateTransaction(view: QsvalprCameraView) {
        super.onAfterUpdateTransaction(view)
        view.start()
    }

    override fun onDropViewInstance(view: QsvalprCameraView) {
        view.release()
        super.onDropViewInstance(view)
    }

    @ReactProp(name = "handle", defaultInt = 0)
    fun setHandle(view: QsvalprCameraView, value: Int) = view.setHandle(value)

    @ReactProp(name = "active", defaultBoolean = true)
    fun setActive(view: QsvalprCameraView, value: Boolean) = view.setActive(value)

    @ReactProp(name = "settings")
    fun setSettings(view: QsvalprCameraView, value: ReadableMap?) = view.setSettings(value)

    override fun getExportedCustomDirectEventTypeConstants(): Map<String, Any> = MapBuilder.of(
        "onResult", MapBuilder.of("registrationName", "onResult"),
        "onError", MapBuilder.of("registrationName", "onError"),
    )
}
