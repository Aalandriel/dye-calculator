package dyecalc.app

import android.content.Context
import dyecalc.core.DosUnit
import dyecalc.core.Dye
import dyecalc.core.Engine
import dyecalc.core.Mix
import dyecalc.core.Slot
import dyecalc.core.recipeId
import dyecalc.core.units
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

data class Recipe(val id: String, val name: String, val mix: Mix)

data class Colourway(val name: String, val slots: List<Slot>)

/** The built-in dyes, recipes and colourways from data/ref.json, named in the chosen DOS unit. */
class Library(val engine: Engine, private val mixes: List<Mix>, val colourways: List<Colourway>, val unit: DosUnit = DosUnit.PERMILLE) {
    val recipes = mixes.map { Recipe(recipeId(it), name(it), it) }
    private val byId = recipes.associateBy { it.id }

    /** The cube is every mix of these three dyes at these DOS steps. */
    val cube = recipes.filter { it.mix.keys.all(CUBE_DYES::contains) && it.inCube() }
    val others = recipes - cube.toSet()

    fun recipe(mix: Mix): Recipe = recipeId(mix).let { byId[it] ?: Recipe(it, name(mix), mix) }
    fun name(mix: Mix) = engine.nameOf(mix, unit)
    fun dos(v: Double) = "${units(v, unit)} ${unit.sign}"
    fun withUnit(unit: DosUnit) = Library(engine, mixes, colourways, unit)
    fun isBuiltIn(recipe: Recipe) = recipe.id in byId

    /** The cube recipe at this position, or null where there is no dye at all. */
    fun cubeAt(m: Double, c: Double, y: Double): Recipe? =
        byId[recipeId(mapOf("643" to m, "624" to c, "601" to y))]

    private fun Recipe.inCube() =
        (mix["643"] ?: 0.0) in MC_STEPS && (mix["624"] ?: 0.0) in MC_STEPS && (mix["601"] ?: 0.0) in Y_STEPS

    companion object {
        private val CUBE_DYES = setOf("643", "624", "601")
        val MC_STEPS = listOf(0.0, 0.025, 0.05, 0.1, 0.2, 0.4)
        val Y_STEPS = listOf(0.0, 0.05, 0.1, 0.2, 0.4, 0.8)

        fun load(context: Context) = parse(context.assets.open("ref.json").bufferedReader().use { it.readText() })

        fun parse(text: String): Library {
            val json = Json { ignoreUnknownKeys = true }
            val root = json.parseToJsonElement(text).jsonObject
            val engine = Engine(json.decodeFromJsonElement<List<Dye>>(root.getValue("dyes")))
            val mixes = json.decodeFromJsonElement<List<Map<String, Double>>>(root.getValue("recipes"))
            val colourways = root.getValue("colourways").jsonArray.map { it.jsonObject }.map {
                Colourway(it.getValue("name").jsonPrimitive.content, json.decodeFromJsonElement<List<Slot>>(it.getValue("slots")))
            }
            return Library(engine, mixes, colourways)
        }
    }
}
