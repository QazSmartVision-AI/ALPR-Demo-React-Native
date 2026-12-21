package ai.qazsmartvision.qsvalpr

import ai.qazsmartvision.alprsdk.Alpr
import ai.qazsmartvision.alprsdk.AlprLicenseException
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import androidx.exifinterface.media.ExifInterface
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableMap
import java.util.concurrent.Executors
import java.util.concurrent.ExecutorService
import java.util.concurrent.atomic.AtomicInteger

/**
 * React Native TurboModule bridging the ALPR SDK. Engines are referred to by handle. The SDK calls run on
 * one background thread; the promise is resolved there.
 */
class QsvalprModule(reactContext: ReactApplicationContext) : NativeQsvalprSpec(reactContext) {
    private val worker: ExecutorService = Executors.newSingleThreadExecutor()
    private val nextHandle = AtomicInteger(1)

    override fun getName() = NAME

    override fun invalidate() {
        worker.execute { QsvalprEngines.closeAll() }
        worker.shutdown()
        super.invalidate()
    }

    override fun create(license: String, threads: Double, promise: Promise) = run(promise) {
        val handle = nextHandle.getAndIncrement()
        QsvalprEngines.put(handle, Alpr.create(reactApplicationContext, license, threads.toInt()))
        handle.toDouble()
    }

    override fun close(handle: Double, promise: Promise) = run(promise) {
        QsvalprEngines.remove(handle.toInt())
        null
    }

    override fun recognizePhoto(handle: Double, path: String, settings: ReadableMap, promise: Promise) = run(promise) {
        val alpr = QsvalprEngines.get(handle.toInt())
        val bitmap = decodeUpright(path)
        QsvalprEngines.toMap(
            alpr.recognize(bitmap, QsvalprEngines.options(settings), QsvalprEngines.thresholds(settings),
                QsvalprEngines.region(settings)),
        )
    }

    /** Runs [body] on the worker and resolves or rejects [promise]. */
    private fun run(promise: Promise, body: () -> Any?) {
        worker.execute {
            try {
                val value = body()
                when (value) {
                    null -> promise.resolve(null)
                    is Double -> promise.resolve(value)
                    is Number -> promise.resolve(value.toDouble())
                    else -> promise.resolve(value)
                }
            } catch (e: AlprLicenseException) {
                promise.reject("license", e.message, e)
            } catch (e: IllegalArgumentException) {
                promise.reject("invalid_argument", e.message, e)
            } catch (e: Exception) {
                promise.reject("engine", e.message, e)
            }
        }
    }

    /** Decodes the photo and turns it upright using its EXIF orientation. */
    private fun decodeUpright(path: String): Bitmap {
        val bitmap = BitmapFactory.decodeFile(path) ?: throw IllegalArgumentException("The image could not be read.")
        val rotation = when (ExifInterface(path).getAttributeInt(
            ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
            ExifInterface.ORIENTATION_ROTATE_90 -> 90f
            ExifInterface.ORIENTATION_ROTATE_180 -> 180f
            ExifInterface.ORIENTATION_ROTATE_270 -> 270f
            else -> 0f
        }
        if (rotation == 0f) return bitmap.ensureArgb()
        val matrix = Matrix().apply { postRotate(rotation) }
        return Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true).ensureArgb()
    }

    private fun Bitmap.ensureArgb(): Bitmap =
        if (config == Bitmap.Config.ARGB_8888) this else copy(Bitmap.Config.ARGB_8888, false)

    companion object {
        const val NAME = "Qsvalpr"
    }
}
