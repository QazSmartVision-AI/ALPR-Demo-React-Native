package ai.qazsmartvision.qsvalpr

import ai.qazsmartvision.alprsdk.Alpr
import ai.qazsmartvision.alprsdk.AlprOptions
import ai.qazsmartvision.alprsdk.AlprRegion
import ai.qazsmartvision.alprsdk.AlprResult
import ai.qazsmartvision.alprsdk.AlprThresholds
import ai.qazsmartvision.alprsdk.Box
import ai.qazsmartvision.alprsdk.Classification
import ai.qazsmartvision.alprsdk.PlateScope
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableMap
import java.util.concurrent.ConcurrentHashMap

/** The engines created by the module, shared with the camera view. */
internal object QsvalprEngines {
    private val engines = ConcurrentHashMap<Int, Alpr>()

    fun put(handle: Int, alpr: Alpr) {
        engines[handle] = alpr
    }

    fun get(handle: Int): Alpr = engines[handle] ?: throw IllegalArgumentException("The engine was closed.")

    fun remove(handle: Int) {
        engines.remove(handle)?.close()
    }

    fun closeAll() {
        engines.values.forEach { it.close() }
        engines.clear()
    }

    /** The options, thresholds and region from the JS settings object. Missing values keep the SDK defaults. */
    fun options(settings: ReadableMap): AlprOptions = AlprOptions(
        color = settings.bool("color", false),
        makeModel = settings.bool("makeModel", false),
        bodyStyle = settings.bool("bodyStyle", false),
        country = settings.bool("country", false),
        plateScope = if (settings.bool("inVehicleOnly", false)) PlateScope.IN_VEHICLE else PlateScope.ANY,
    )

    fun thresholds(settings: ReadableMap): AlprThresholds = AlprThresholds(
        score = settings.double("score", 0.5).toFloat(),
        minRecognitionScore = settings.double("minRecognitionScore", 0.1),
    )

    fun region(settings: ReadableMap): AlprRegion? {
        if (!settings.hasKey("region") || settings.isNull("region")) return null
        val r = settings.getMap("region") ?: return null
        return AlprRegion(
            left = r.double("left", 0.0).toFloat(),
            top = r.double("top", 0.0).toFloat(),
            right = r.double("right", 1.0).toFloat(),
            bottom = r.double("bottom", 1.0).toFloat(),
        )
    }

    /** The SDK result as a React Native map: sizes, timing, vehicles and plates. */
    fun toMap(found: AlprResult): WritableMap {
        val map = Arguments.createMap()
        map.putInt("width", found.width)
        map.putInt("height", found.height)
        map.putDouble("processingMs", found.processingMs.toDouble())
        val vehicles = Arguments.createArray()
        for (v in found.vehicles) {
            val m = Arguments.createMap()
            m.putMap("bounds", box(v.bounds))
            m.putDouble("score", v.score.toDouble())
            m.putMap("color", label(v.color))
            m.putMap("makeModel", label(v.makeModel))
            m.putMap("bodyStyle", label(v.bodyStyle))
            vehicles.pushMap(m)
        }
        map.putArray("vehicles", vehicles)
        val plates = Arguments.createArray()
        for (p in found.plates) {
            val m = Arguments.createMap()
            m.putMap("bounds", box(p.bounds))
            m.putDouble("score", p.score.toDouble())
            m.putString("text", p.text)
            m.putDouble("recognitionScore", p.recognitionScore)
            m.putBoolean("needsReview", p.needsReview)
            putOptionalString(m, "country", p.country)
            putOptionalString(m, "region", p.region)
            p.meanCharScore?.let { m.putDouble("meanCharScore", it.toDouble()) }
            p.minCharScore?.let { m.putDouble("minCharScore", it.toDouble()) }
            p.origin?.let { m.putDouble("originScore", it.score.toDouble()) }
            plates.pushMap(m)
        }
        map.putArray("plates", plates)
        return map
    }

    private fun box(b: Box): WritableMap {
        val m = Arguments.createMap()
        m.putInt("left", b.left)
        m.putInt("top", b.top)
        m.putInt("right", b.right)
        m.putInt("bottom", b.bottom)
        return m
    }

    private fun label(c: Classification?): WritableMap? {
        if (c == null) return null
        val m = Arguments.createMap()
        m.putString("label", c.label)
        m.putDouble("score", c.score.toDouble())
        putOptionalString(m, "make", c.make)
        putOptionalString(m, "model", c.model)
        return m
    }

    private fun putOptionalString(map: WritableMap, key: String, value: String?) {
        if (value == null) map.putNull(key) else map.putString(key, value)
    }
}

internal fun ReadableMap.bool(key: String, fallback: Boolean): Boolean =
    if (hasKey(key) && !isNull(key)) getBoolean(key) else fallback

internal fun ReadableMap.double(key: String, fallback: Double): Double =
    if (hasKey(key) && !isNull(key)) getDouble(key) else fallback
