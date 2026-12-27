package dyecalc.app

import java.math.BigDecimal
import java.math.RoundingMode

/** Rounds and drops trailing zeros: 12.50 becomes 12.5. */
fun short(v: Double, decimals: Int): String {
    val n = BigDecimal.valueOf(v).setScale(decimals, RoundingMode.HALF_UP)
    return if (n.signum() == 0) "0" else n.stripTrailingZeros().toPlainString()
}

fun grams(g: Double) = short(g, if (g >= 10) 1 else if (g >= 1) 2 else 3) + " g"
fun millilitres(ml: Double) = short(ml, if (ml >= 100) 0 else if (ml >= 10) 1 else 2) + " ml"
fun percent(v: Double) = short(v, 4) + " %"

/** Reads what someone typed, with a comma or a point. Null when it is not a number above 0. */
fun typedNumber(text: String): Double? = text.trim().replace(',', '.').toDoubleOrNull()?.takeIf { it > 0 && it.isFinite() }
