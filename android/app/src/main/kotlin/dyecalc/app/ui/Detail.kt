package dyecalc.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import dyecalc.app.Colourway
import dyecalc.app.Library
import dyecalc.app.R
import dyecalc.app.Recipe
import dyecalc.app.grams
import dyecalc.app.millilitres
import dyecalc.app.percent
import dyecalc.app.short
import dyecalc.app.typedNumber
import dyecalc.core.AmountRow
import dyecalc.core.DosUnit
import dyecalc.core.DyeSettings
import dyecalc.core.Warn
import dyecalc.core.colourwayShares

/** Until settings can be changed in the app, it uses the standard ones from the spec (rule 3). */
private val settings = DyeSettings()

@Composable
fun RecipeDetail(library: Library, recipe: Recipe, weight: String, onWeight: (String) -> Unit, onBack: (() -> Unit)?) {
    val rows = typedNumber(weight)?.let { library.engine.colourRows(recipe.mix, it, settings) }
    DetailPage(listOf(library.swatch(recipe.mix)), recipe.name, "", onBack) {
        WeightField(weight, onWeight)
        if (rows != null) {
            Amounts(library, rows)
            StockToMix(library, rows)
        }
    }
}

@Composable
fun ColourwayDetail(library: Library, colourway: Colourway, weight: String, onWeight: (String) -> Unit, onBack: (() -> Unit)?) {
    val shares = typedNumber(weight)?.let { colourwayShares(colourway.slots, it) }
    val swatches = colourway.slots.map { library.swatch(it.dyes) }
    DetailPage(swatches, colourway.name, colourCount(colourway) + " on one skein", onBack) {
        WeightField(weight, onWeight)
        if (shares != null) {
            val rows = shares.map { library.engine.colourRows(it.slot.dyes, it.g, settings) }
            shares.forEachIndexed { i, share ->
                Row(
                    Modifier.padding(top = 28.dp, bottom = 4.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Bobbin(listOf(swatches[i]), width = 32.dp)
                    Column {
                        Text(library.name(share.slot.dyes), style = MaterialTheme.typography.titleMedium)
                        Quiet("Colour ${i + 1}, on ${grams(share.g)} of yarn")
                    }
                }
                Amounts(library, rows[i])
            }
            StockToMix(library, rows.flatten())
        }
    }
}

/** Opened from the recipe list. More settings follow when the app can save records. */
@Composable
fun SettingsPage(library: Library, onUnit: (DosUnit) -> Unit, onBack: (() -> Unit)?) =
    DetailPage(emptyList(), "Settings", "", onBack) {
        Text("Depth of shade (DOS)", style = MaterialTheme.typography.titleMedium)
        Row(Modifier.padding(vertical = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            DosUnit.entries.forEach { u ->
                FilterChip(u == library.unit, { onUnit(u) }, label = { Text("DOS ${u.sign}") }, modifier = Modifier.heightIn(min = 48.dp))
            }
        }
        Quiet("Used wherever a DOS is shown or typed, and in recipe names. ${library.dos(0.1)} Magenta is ${library.name(mapOf("643" to 0.1))}. Stock strengths stay in %.")
    }

@Composable
private fun DetailPage(
    swatch: List<Color>,
    title: String,
    subtitle: String,
    onBack: (() -> Unit)?,
    content: @Composable ColumnScope.() -> Unit,
) = Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surface), Alignment.TopCenter) {
    Column(
        Modifier
            .widthIn(max = 720.dp)
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .windowInsetsPadding(WindowInsets.safeDrawing)
            .padding(horizontal = 16.dp, vertical = 8.dp),
    ) {
        if (onBack != null) IconButton(onBack) { Icon(painterResource(R.drawable.ic_back), "Back to recipes") }
        Row(
            Modifier.padding(top = 8.dp, bottom = 20.dp),
            horizontalArrangement = Arrangement.spacedBy(16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (swatch.isNotEmpty()) Bobbin(swatch, width = 64.dp)
            Column {
                Text(title, Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineSmall)
                if (subtitle.isNotEmpty()) Quiet(subtitle)
            }
        }
        content()
    }
}

@Composable
private fun WeightField(weight: String, onWeight: (String) -> Unit) {
    val valid = typedNumber(weight) != null
    FlowRow(
        Modifier.padding(bottom = 12.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        OutlinedTextField(
            value = weight,
            onValueChange = onWeight,
            modifier = Modifier.width(132.dp),
            label = { Text("Yarn weight") },
            suffix = { Text("g") },
            isError = !valid,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
            singleLine = true,
        )
        listOf("20", "50", "100").forEach { g ->
            FilterChip(weight == g, { onWeight(g) }, label = { Text("$g g", maxLines = 1) }, modifier = Modifier.heightIn(min = 48.dp))
        }
    }
    if (!valid) Text("Type a weight above 0.", Modifier.padding(top = 4.dp), color = MaterialTheme.colorScheme.error)
}

/** One line per dye. The ml to pour is the largest thing on the screen, to read from a step away. */
@Composable
private fun Amounts(library: Library, rows: List<AmountRow>) = rows.forEach { row ->
    Row(Modifier.fillMaxWidth().heightIn(min = 72.dp).padding(vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        val dye = library.engine.dye(row.no)
        Box(Modifier.size(16.dp).background(hexColour(dye?.hex ?: "#999999"), CircleShape).border(1.dp, MaterialTheme.colorScheme.outlineVariant, CircleShape))
        Column(Modifier.weight(1f).padding(horizontal = 12.dp)) {
            Text(library.engine.code(row.no), style = MaterialTheme.typography.titleLarge)
            Quiet("${dye?.name ?: "Dye ${row.no}"}, ${library.dos(row.dos)}")
            Quiet("${grams(row.g)} dye")
        }
        Column(horizontalAlignment = Alignment.End) {
            val strength = row.strength
            if (strength == null) {
                Warning("No stock fits")
            } else {
                Text(millilitres(row.ml), style = MaterialTheme.typography.headlineLarge)
                Quiet("${percent(strength)} ${if (strength == settings.main) "main stock" else "stock"}")
            }
            if (row.warn == Warn.UNDER) Warning("Under ${millilitres(settings.minMl)}")
            if (row.warn == Warn.OVER) Warning("Over ${millilitres(settings.maxMl)}")
        }
    }
    HorizontalDivider()
}

/** Powder and water for every stock these amounts use (rule 7). */
@Composable
private fun StockToMix(library: Library, rows: List<AmountRow>) {
    val batches = library.engine.batches(rows, settings)
    if (batches.isEmpty()) return
    Text("Stock to mix, if you have none left", Modifier.padding(top = 32.dp, bottom = 8.dp).semantics { heading() }, style = MaterialTheme.typography.titleLarge)
    batches.forEach { b ->
        Row(Modifier.fillMaxWidth().padding(vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(library.engine.code(b.no), style = MaterialTheme.typography.titleMedium)
                Quiet("${percent(b.strength)} stock")
            }
            Text("${grams(b.powder)} in ${millilitres(b.water)}", style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.End)
        }
        HorizontalDivider()
    }
}

@Composable
private fun Quiet(text: String) = Text(text, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)

@Composable
private fun Warning(text: String) = Text(
    text,
    Modifier.background(MaterialTheme.colorScheme.errorContainer, MaterialTheme.shapes.extraSmall).padding(horizontal = 6.dp, vertical = 2.dp),
    style = MaterialTheme.typography.labelLarge,
    color = MaterialTheme.colorScheme.error,
)
