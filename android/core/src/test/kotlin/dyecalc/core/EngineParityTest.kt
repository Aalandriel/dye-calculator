package dyecalc.core

import java.io.File
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.double
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

/** Compares the Kotlin engine with answers saved from js/engine.js (tools/make-parity-fixture.js). */
class EngineParityTest {
    private val json = Json { ignoreUnknownKeys = true }
    private val fixture = json.parseToJsonElement(javaClass.getResource("/parity.json")!!.readText()).jsonObject
    private val ref = json.parseToJsonElement(File(System.getProperty("ref.json")).readText()).jsonObject
    private val engine = Engine(json.decodeFromJsonElement<List<Dye>>(ref["dyes"]!!))
    private val settings = json.decodeFromJsonElement<List<DyeSettings>>(fixture["settings"]!!)

    private fun cases(name: String) = fixture[name]!!.jsonArray.map { it.jsonObject }.also { assertTrue(it.isNotEmpty()) }
    private fun JsonObject.str(k: String) = this[k]!!.jsonPrimitive.content
    private fun JsonObject.num(k: String) = this[k]!!.jsonPrimitive.double
    private fun mix(e: JsonElement?): Mix = json.decodeFromJsonElement<Map<String, Double>>(e!!)
    private fun near(want: Double, got: Double, what: String) =
        assertTrue(abs(want - got) <= 1e-9 * maxOf(1.0, abs(want)), "$what: web app $want, Kotlin $got")
    private fun nearAll(want: JsonArray, got: List<Double>, what: String) {
        assertEquals(want.size, got.size, what)
        want.forEachIndexed { i, w -> near(w.jsonPrimitive.double, got[i], "$what[$i]") }
    }
    private fun warn(text: String) = when (text) {
        "under" -> Warn.UNDER
        "over" -> Warn.OVER
        "none" -> Warn.NO_STOCK
        else -> Warn.NONE
    }

    @Test fun `recipe names, identities and colours`() = cases("recipes").forEach {
        val m = mix(it["mix"])
        assertEquals(it.str("id"), recipeId(m))
        assertEquals(it.str("id"), recipeId(mixOf(it.str("id"))))
        assertEquals(it.str("colour"), engine.mixColour(m), it.str("id"))
        val names = it["names"]!!.jsonObject
        assertEquals(DosUnit.entries.map { u -> u.name.lowercase() }, names.keys.toList())
        for (unit in DosUnit.entries) {
            val want = names[unit.name.lowercase()]!!.jsonObject
            assertEquals(want.str("name"), engine.nameOf(m, unit))
            assertEquals(want.str("parsed"), recipeId(engine.parseName(want.str("name"), unit).orEmpty()))
        }
    }

    @Test fun `typed names are read or refused alike`() = cases("typed").forEach {
        val got = engine.parseName(it.str("text"), DosUnit.PERMILLE)
        assertEquals(it["id"]!!.jsonPrimitive.contentOrNull, got?.let(::recipeId), it.str("text"))
    }

    @Test fun `a run is the sum of its passes`() = cases("sums").forEach {
        assertEquals(it.str("id"), recipeId(runMix(it["passes"]!!.jsonArray.map(::mix))))
    }

    @Test fun `amounts to pour and stock to mix`() = cases("amounts").forEach { c ->
        val s = settings[c["si"]!!.jsonPrimitive.int]
        val rows = engine.colourRows(mix(c["mix"]), c.num("yarn"), s)
        val wantRows = c["rows"]!!.jsonArray.map { it.jsonObject }
        assertEquals(wantRows.map { it.str("no") }, rows.map { it.no })
        wantRows.zip(rows).forEach { (w, r) ->
            assertEquals(w["strength"]!!.jsonPrimitive.doubleOrNull, r.strength)
            near(w.num("g"), r.g, "g")
            near(w.num("ml"), r.ml, "ml")
            assertEquals(warn(w.str("warn")), r.warn)
        }
        val batches = engine.batches(rows, s)
        val wantBatches = c["batches"]!!.jsonArray.map { it.jsonObject }
        assertEquals(wantBatches.map { it.str("no") to it.num("strength") }, batches.map { it.no to it.strength })
        wantBatches.zip(batches).forEach { (w, b) ->
            near(w.num("need"), b.need, "need")
            near(w.num("powder"), b.powder, "powder")
            near(w.num("water"), b.water, "water")
            assertEquals(warn(w.str("warn")), b.warn)
        }
    }

    @Test fun gradients() = cases("gradients").forEach { c ->
        val g = engine.gradient(c.str("no"), c["steps"]!!.jsonArray.map { it.jsonPrimitive.double }, c.num("yarn"), DyeSettings())
        near(c.num("total"), g.total, "total")
        near(c.num("totalYarn"), g.yarn, "yarn")
    }

    @Test fun `colourway shares`() = cases("colourways").forEach { c ->
        val slots = json.decodeFromJsonElement<List<Slot>>(c["slots"]!!)
        nearAll(c["g"]!!.jsonArray, colourwayShares(slots, 100.0).map { it.g }, "share")
    }

    @Test fun `skein splits draw the same sections from the same seed`() = cases("splits").forEach { c ->
        val p = SplitPlan(
            skeinG = c.num("skeinG"), mPer100 = c.num("mPer100"), colours = c["colours"]!!.jsonPrimitive.int,
            random = c.str("mode") == "random", repeats = c["repeats"]!!.jsonPrimitive.int,
            min = c.num("min"), max = c.num("max"), balance = c["balance"]!!.jsonPrimitive.boolean,
            seed = c["seed"]!!.jsonPrimitive.int,
        )
        val want = c["sections"]!!.jsonArray.map { it.jsonObject }
        val got = drawSplit(p)
        assertEquals(want.map { it["c"]!!.jsonPrimitive.int }, got.map { it.c })
        want.zip(got).forEach { (w, g) -> near(w.num("m"), g.m, "metres") }
        nearAll(c["grams"]!!.jsonArray, splitExpected(p.copy(sections = got)).grams, "grams")
    }

    @Test fun `superwash from the composition text`() = cases("superwash").forEach {
        assertEquals(it.str("sw").uppercase(), superwash(it.str("t")).name, it.str("t"))
    }

    @Test fun `weighed grams win over the split plan`() {
        val slots = listOf(Slot(mapOf("601" to 0.1), 1.0), Slot(mapOf("624" to 0.1), 1.0))
        val split = SplitPlan(100.0, 400.0, 2, sections = listOf(Section(0, 200.0), Section(1, 200.0)), weighed = listOf(48.0, 0.0))
        assertEquals(listOf(48.0, 50.0), colourwayShares(slots, 100.0, split).map { it.g })
        assertEquals(listOf(ShareSource.WEIGHED, ShareSource.SPLIT), colourwayShares(slots, 100.0, split).map { it.from })
    }
}
