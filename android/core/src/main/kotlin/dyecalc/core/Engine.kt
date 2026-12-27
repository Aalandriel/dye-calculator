package dyecalc.core

import java.math.BigDecimal
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sqrt
import kotlinx.serialization.Serializable

// The dye maths, ported from js/engine.js. Rule numbers refer to the spec.
// EngineParityTest checks this file against the web app's own results.

/** Dye number to DOS %. */
typealias Mix = Map<String, Double>

@Serializable
data class Dye(
    val no: String,
    val name: String,
    val hex: String,
    val stock: Boolean,
    val ci: String = "",
    val mix: Boolean = false,
    val wash: String = "",
    val light: String = "",
    val code: String = "",
)

/** Rule 3. Strengths are g per 100 ml. */
@Serializable
data class DyeSettings(
    val main: Double = 0.1,
    val others: List<Double> = listOf(1.0, 0.5, 0.05, 0.01),
    val minWeigh: Double = 0.1,
    val lo: Double = 10.0,
    val hi: Double = 100.0,
    val minMl: Double = 1.0,
    val maxMl: Double = 500.0,
    val yarn: Double = 100.0,
)

/** How DOS is shown and typed, also in names. Stored values are always in %. Saved by its lower-case name, as in the web app. */
enum class DosUnit(val sign: String, val perPercent: Int) { PERMILLE("‰", 10), PERCENT("%", 1) }

enum class Warn { NONE, UNDER, OVER, NO_STOCK }

data class AmountRow(val no: String, val dos: Double, val g: Double, val strength: Double?, val ml: Double, val warn: Warn)

data class Batch(val no: String, val strength: Double, val need: Double, val powder: Double, val water: Double, val warn: Warn)

data class Gradient(val rows: List<AmountRow>, val total: Double, val yarn: Double)

@Serializable
data class Slot(val dyes: Map<String, Double>, val repeats: Double = 0.0)

enum class ShareSource { REPEATS, SPLIT, WEIGHED }

data class Share(val slot: Slot, val g: Double, val from: ShareSource)

@Serializable
data class Section(val c: Int, val m: Double)

data class SplitPlan(
    val skeinG: Double,
    val mPer100: Double,
    val colours: Int,
    val random: Boolean = false,
    val repeats: Int = 1,
    val min: Double = 3.0,
    val max: Double = 9.0,
    val balance: Boolean = true,
    val seed: Int = 1,
    val sections: List<Section> = emptyList(),
    val weighed: List<Double> = emptyList(),
)

data class SplitExpected(val length: Double, val metres: List<Double>, val grams: List<Double>, val shares: List<Double>)

enum class Superwash { YES, NO, PART }

private const val MAGENTA = "643"
private const val TURQUOISE = "624"
private const val YELLOW = "601"
private const val JET_BLACK = "639"

private fun jsRound(v: Double) = floor(v + 0.5)
internal fun r6(v: Double) = jsRound(v * 1e6) / 1e6
internal fun plain(v: Double): String =
    if (v == 0.0) "0" else BigDecimal.valueOf(v).stripTrailingZeros().toPlainString()

fun cleanMix(mix: Mix): Mix = mix.mapValues { r6(it.value) }.filterValues { it > 0 }

fun addMix(a: Mix, b: Mix, k: Double = 1.0): Mix {
    val out = a.toMutableMap()
    for ((no, v) in b) out[no] = r6((out[no] ?: 0.0) + v * k)
    return cleanMix(out)
}

/** The colour of a run is the sum of its passes (rule 14). */
fun runMix(passes: List<Mix>): Mix = passes.fold(emptyMap()) { a, p -> addMix(a, p) }

/** Identity is the mix, never the name (rule 11). */
fun recipeId(mix: Mix): String = cleanMix(mix).toSortedMap().entries.joinToString(",") { "${it.key}:${plain(it.value)}" }

/** The mix behind an identity. */
fun mixOf(id: String): Mix = id.split(",").filter { it.isNotEmpty() }.associate { it.substringBefore(":") to it.substringAfter(":").toDouble() }

/** DOS % as a number in the chosen unit (rule 10). */
fun units(dos: Double, unit: DosUnit): String = plain(r6(dos * unit.perPercent))

fun dyeGrams(yarnG: Double, dos: Double) = yarnG * dos / 100 // rule 1
fun mlOf(g: Double, strength: Double) = g / strength * 100 // rule 2
fun skeinLength(g: Double, mPer100: Double) = g * mPer100 / 100 // rule 24
fun skeinsToDye(skeins: Int, retain: Boolean) = max(0, skeins - if (retain && skeins > 0) 1 else 0) // rule 20

/** Everything that depends on the list of dyes: names, order, amounts. */
class Engine(val dyes: List<Dye>) {
    private val byNo = dyes.associateBy { it.no }
    private val byCode = dyes.filter { it.code.isNotEmpty() }.associate { it.code to it.no }
    private val order: List<String> = run {
        val fixed = setOf(MAGENTA, TURQUOISE, YELLOW, JET_BLACK)
        listOf(MAGENTA, TURQUOISE, YELLOW) + dyes.filter { it.stock && it.no !in fixed }.map { it.no } + JET_BLACK
    }

    fun dye(no: String): Dye? = byNo[no]
    fun code(no: String): String = byNo[no]?.code?.ifEmpty { null } ?: "D$no"

    private fun rank(no: String): Int = order.indexOf(no).let { if (it >= 0) it else 900 + (no.toIntOrNull() ?: 0) }

    // ---------- recipe names (rules 9-11) ----------
    fun nameOf(mix: Mix, unit: DosUnit): String =
        cleanMix(mix).entries.sortedBy { rank(it.key) }.joinToString(" ") { code(it.key) + units(it.value, unit) }

    /**
     * Reads a name such as "M1 C2 Y4". Null if a part is not a known letter code and a number.
     * Names with underscores (M100_C200) used another unit, so they are refused rather than read as a far
     * stronger or weaker dye.
     */
    fun parseName(name: String, unit: DosUnit): Mix? {
        val out = linkedMapOf<String, Double>()
        for (part in name.trim().uppercase().replace(',', '.').split(SPACES)) {
            val (letters, number) = NAME_PART.matchEntire(part)?.destructured ?: return null
            val no = byCode[letters] ?: if (letters == "K") JET_BLACK else return null
            val v = number.toDouble()
            if (v != 0.0) out[no] = r6(v / unit.perPercent)
        }
        return out
    }

    // ---------- amounts (rules 1-8) ----------
    fun pickStrength(g: Double, s: DyeSettings): Double? { // rule 4
        val list = strengths(s)
        if (g <= 0 || list.isEmpty()) return null
        fun score(x: Double) = distance(mlOf(g, x), s)
        fun fromMain(x: Double) = abs(ln(x / s.main))
        var best = list.first()
        for (x in list) {
            val a = score(x)
            val b = score(best)
            if (a < b - 1e-12 || (abs(a - b) < 1e-12 && fromMain(x) < fromMain(best))) best = x
        }
        return if (s.main in list && score(s.main) <= score(best) + NEAR_TIE) s.main else best
    }

    fun amount(no: String, dos: Double, yarnG: Double, s: DyeSettings): AmountRow {
        val g = dyeGrams(yarnG, dos)
        val strength = pickStrength(g, s)
            ?: return AmountRow(no, dos, g, null, 0.0, if (g > 0) Warn.NO_STOCK else Warn.NONE)
        val ml = mlOf(g, strength)
        val warn = when { // rule 8
            ml < s.minMl - 1e-9 -> Warn.UNDER
            ml > s.maxMl + 1e-9 -> Warn.OVER
            else -> Warn.NONE
        }
        return AmountRow(no, dos, g, strength, ml, warn)
    }

    /** One colour on a yarn weight, one row per dye in recipe order. */
    fun colourRows(mix: Mix, yarnG: Double, s: DyeSettings): List<AmountRow> =
        cleanMix(mix).entries.sortedBy { rank(it.key) }.map { amount(it.key, it.value, yarnG, s) }

    /** Stock to mix: one batch per dye and strength (rule 7). */
    fun batches(rows: List<AmountRow>, s: DyeSettings): List<Batch> =
        rows.filter { it.strength != null }.groupBy { it.no to it.strength!! }.map { (key, rs) ->
            val need = rs.sumOf { it.g }
            val powder = max(need, s.minWeigh)
            val water = mlOf(powder, key.second)
            Batch(key.first, key.second, need, powder, water, if (water > s.maxMl + 1e-9) Warn.OVER else Warn.NONE)
        }.sortedWith(compareBy<Batch> { rank(it.no) }.thenByDescending { it.strength })

    fun gradient(no: String, steps: List<Double>, yarnG: Double, s: DyeSettings): Gradient { // rule 19
        val rows = steps.filter { it > 0 }.map { amount(no, it, yarnG, s) }
        return Gradient(rows, rows.sumOf { it.g }, yarnG * rows.size)
    }

    /** On-screen colour guess, never shown as accurate. */
    fun mixColour(mix: Mix): String {
        val rgb = doubleArrayOf(1.0, 1.0, 1.0)
        var any = false
        for ((no, dos) in cleanMix(mix)) {
            val hex = byNo[no]?.hex ?: continue
            any = true
            val k = min(2.2, sqrt(dos) * 1.4)
            for (i in 0..2) {
                val channel = hex.substring(1 + i * 2, 3 + i * 2).toInt(16)
                rgb[i] *= (0.12 + 0.88 * channel / 255).pow(k)
            }
        }
        if (!any) return "#f4f2ee"
        return "#" + rgb.joinToString("") { jsRound(min(1.0, it) * 255).toInt().toString(16).padStart(2, '0') }
    }

    companion object {
        private val NAME_PART = Regex("([A-Z]+)([0-9]*\\.?[0-9]+)")
        private val SPACES = Regex("\\s+")

        /** The main stock wins when it is within 25 % of the best strength. */
        private val NEAR_TIE = ln(1.25)

        fun strengths(s: DyeSettings): List<Double> = // rule 5
            (listOf(s.main) + s.others.filter { it != s.main }).filter { it > 0 && mlOf(s.minWeigh, it) <= s.maxMl + 1e-9 }

        /** How far a volume sits from the comfortable range, as a log ratio (0 = inside). */
        private fun distance(ml: Double, s: DyeSettings) = when {
            ml < s.lo -> ln(s.lo / ml)
            ml > s.hi -> ln(ml / s.hi)
            else -> 0.0
        }
    }
}

// ---------- colourways and splits (rules 18, 23-26) ----------

/** Weighed grams win, then the split plan's expected grams, then repeats. */
fun colourwayShares(slots: List<Slot>, yarnG: Double, split: SplitPlan? = null): List<Share> {
    val base = if (split != null && split.sections.isNotEmpty()) {
        val grams = splitExpected(split).grams
        slots.mapIndexed { i, sl -> Share(sl, grams.getOrElse(i) { 0.0 }, ShareSource.SPLIT) }
    } else {
        val total = slots.sumOf { it.repeats }.let { if (it == 0.0) 1.0 else it }
        slots.map { Share(it, yarnG * it.repeats / total, ShareSource.REPEATS) }
    }
    return base.mapIndexed { i, share ->
        val w = split?.weighed?.getOrNull(i) ?: 0.0
        if (w > 0) share.copy(g = w, from = ShareSource.WEIGHED) else share
    }
}

/** mulberry32, the same generator as the web app, so a saved draw can be redrawn exactly. */
internal class Rng(seed: Int) {
    private var a = seed
    fun next(): Double {
        a += 0x6D2B79F5
        var t = (a xor (a ushr 15)) * (1 or a)
        t = (t + (t xor (t ushr 7)) * (61 or t)) xor t
        return (t xor (t ushr 14)).toUInt().toDouble() / 4294967296.0
    }
}

fun drawSplit(p: SplitPlan): List<Section> {
    val length = skeinLength(p.skeinG, p.mPer100)
    val n = max(1, p.colours)
    if (length <= 0) return emptyList()
    if (!p.random) {
        val reps = max(1, p.repeats)
        return List(reps * n) { Section(it % n, length / (n * reps)) }
    }
    val lo = max(0.1, min(p.min, p.max))
    val hi = max(lo, max(p.min, p.max))
    val rng = Rng(if (p.seed == 0) 1 else p.seed)
    return if (p.balance) drawBalanced(length, n, lo, hi, rng) else drawFree(length, n, lo, hi, rng)
}

/** Whole rounds only: every colour gets the same number of sections, adding up to the same total. */
private fun drawBalanced(length: Double, n: Int, lo: Double, hi: Double, rng: Rng): List<Section> {
    val target = length / n
    val wanted = jsRound(target / ((lo + hi) / 2))
    val k = maxOf(kotlin.math.ceil(target / hi - 1e-9), min(floor(target / lo + 1e-9), wanted), 1.0).toInt()
    fun inside(x: Double) = x > lo + 1e-9 && x < hi - 1e-9
    val columns = List(n) {
        var xs = List(k) { lo + rng.next() * (hi - lo) }
        for (round in 0 until 20) { // scale to the target, keep inside the range
            val sum = xs.sum()
            if (abs(target - sum) < 1e-6) break
            val free = xs.count(::inside).let { if (it == 0) k else it }
            val d = (target - sum) / free
            xs = xs.map { x -> min(hi, max(lo, x + if (inside(x) || free == k) d else 0.0)) }
        }
        xs
    }
    return List(k * n) { Section(it % n, columns[it % n][it / n]) }
}

private fun drawFree(length: Double, n: Int, lo: Double, hi: Double, rng: Rng): List<Section> {
    val out = mutableListOf<Section>()
    var used = 0.0
    while (used < length - 1e-9 && out.size < 5000) {
        val drawn = lo + rng.next() * (hi - lo)
        val m = if (used + drawn > length) length - used else drawn // last section trimmed to fit
        out += Section(out.size % n, m)
        used += m
    }
    return out
}

fun splitExpected(p: SplitPlan): SplitExpected { // rule 25
    val length = skeinLength(p.skeinG, p.mPer100)
    val metres = DoubleArray(p.colours)
    for (s in p.sections) if (s.c in metres.indices) metres[s.c] += s.m
    val grams = metres.map { if (length > 0) it / length * p.skeinG else 0.0 }
    return SplitExpected(length, metres.toList(), grams, grams.map { if (p.skeinG > 0) it / p.skeinG else 0.0 })
}

// ---------- yarn (rule 22) ----------
private val NON_SW = Regex("non[\\s-]*super\\s*wash")
private val SW = Regex("super\\s*wash|\\bsw\\b")
private val TREATED = Regex("superwash|easy ?wash")
private val ANIMAL = Regex("wool|merino|alpaca|mohair|cashmere|yak|bfl|bluefaced|camel|angora|silk")
private val PERCENT = Regex("\\d+\\s*%")

fun superwash(composition: String): Superwash {
    val t = composition.lowercase().replace(NON_SW, "untreated").replace(SW, "superwash")
    if (!TREATED.containsMatchIn(t)) return Superwash.NO
    // Part superwash when another animal fibre is listed without superwash in its own share.
    val untreated = t.split(PERCENT).any { ANIMAL.containsMatchIn(it) && !TREATED.containsMatchIn(it) && "silk" !in it }
    return if (untreated) Superwash.PART else Superwash.YES
}
