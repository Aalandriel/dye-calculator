package dyecalc.app.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.PrimaryTabRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.VerticalDivider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableDoubleStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import dyecalc.app.Colourway
import dyecalc.app.Library
import dyecalc.app.R
import dyecalc.app.Recipe
import dyecalc.core.DosUnit
import dyecalc.core.Mix
import dyecalc.core.mixOf
import dyecalc.core.units

/** From this width the list and the open recipe sit side by side (tablets). */
private val TWO_PANES = 720.dp

/** What is open: "recipe:624:0.2,643:0.1", "colourway:1_1" or "settings". Text, so Android can restore it. */
private const val RECIPE = "recipe:"
private const val COLOURWAY = "colourway:"
private const val SETTINGS = "settings"

@Composable
fun RecipesPlace(library: Library, onUnit: (DosUnit) -> Unit) {
    var open by rememberSaveable { mutableStateOf<String?>(null) }
    var weight by rememberSaveable { mutableStateOf("100") }
    val list = rememberLazyListState()

    @Composable
    fun Detail(onBack: (() -> Unit)?) {
        val key = open ?: return
        if (key == SETTINGS) {
            SettingsPage(library, onUnit, onBack)
        } else if (key.startsWith(COLOURWAY)) {
            library.colourways.find { it.name == key.removePrefix(COLOURWAY) }
                ?.let { ColourwayDetail(library, it, weight, { weight = it }, onBack) }
        } else {
            RecipeDetail(library, library.recipe(mixOf(key.removePrefix(RECIPE))), weight, { weight = it }, onBack)
        }
    }

    Surface(color = MaterialTheme.colorScheme.background, modifier = Modifier.fillMaxSize()) {
        BoxWithConstraints {
            if (maxWidth >= TWO_PANES) {
                Row {
                    RecipeList(library, list, open, { open = it }, Modifier.width(400.dp))
                    VerticalDivider()
                    Box(Modifier.weight(1f)) {
                        Detail(onBack = null)
                        if (open == null) {
                            Text(
                                "Pick a recipe or colourway to see its amounts at any yarn weight.",
                                Modifier.align(Alignment.Center).padding(32.dp),
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                textAlign = TextAlign.Center,
                            )
                        }
                    }
                }
            } else if (open == null) {
                RecipeList(library, list, null, { open = it })
            } else {
                BackHandler { open = null }
                Detail(onBack = { open = null })
            }
        }
    }
}

@Composable
private fun RecipeList(
    library: Library,
    listState: LazyListState,
    open: String?,
    onOpen: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    var query by rememberSaveable { mutableStateOf("") }
    var tab by rememberSaveable { mutableIntStateOf(0) }
    var yellow by rememberSaveable { mutableDoubleStateOf(0.1) }

    Column(
        modifier
            .background(MaterialTheme.colorScheme.surface)
            .windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Top + WindowInsetsSides.Horizontal)),
    ) {
        Row(Modifier.padding(start = 16.dp, end = 4.dp, top = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            Text("Recipes", Modifier.weight(1f), style = MaterialTheme.typography.headlineSmall)
            IconButton({ onOpen(SETTINGS) }) { Icon(painterResource(R.drawable.ic_settings), "Settings") }
        }
        SearchField(query) { query = it }
        if (query.isBlank()) {
            PrimaryTabRow(tab, containerColor = Color.Transparent) {
                listOf("Cube", "Colourways").forEachIndexed { i, label ->
                    Tab(tab == i, { tab = i }, unselectedContentColor = MaterialTheme.colorScheme.onSurfaceVariant, text = { Text(label, style = MaterialTheme.typography.titleMedium) })
                }
            }
        }
        LazyColumn(
            state = listState,
            modifier = Modifier.fillMaxSize(),
            contentPadding = WindowInsets.safeDrawing.only(WindowInsetsSides.Bottom).asPaddingValues(),
        ) {
            when {
                query.isNotBlank() -> searchResults(library, query, open, onOpen)
                tab == 0 -> {
                    item { Cube(library, yellow, { yellow = it }, open, onOpen) }
                    item { GroupTitle("Pastels and others") }
                    items(library.others, key = { it.id }) { RecipeRow(library, it, open, onOpen) }
                }
                else -> items(library.colourways, key = { it.name }) { ColourwayRow(library, it, open, onOpen) }
            }
        }
    }
}

private fun LazyListScope.searchResults(
    library: Library,
    query: String,
    open: String?,
    onOpen: (String) -> Unit,
) {
    val text = query.trim().uppercase().replace(',', '.').replace(Regex("\\s+"), " ")
    val typed = library.engine.parseName(text, library.unit)?.takeIf { it.isNotEmpty() }?.let(library::recipe)
    val recipes = library.recipes.filter { text in it.name && it.id != typed?.id }
    val colourways = library.colourways.filter { text.replace(' ', '_') in it.name.uppercase() }
    if (typed != null) {
        item { GroupTitle("Exactly this") }
        item { RecipeRow(library, typed, open, onOpen, if (library.isBuiltIn(typed)) null else "not in your list") }
    }
    if (colourways.isNotEmpty()) {
        item { GroupTitle("Colourways") }
        items(colourways) { ColourwayRow(library, it, open, onOpen) }
    }
    if (recipes.isNotEmpty()) {
        item { GroupTitle("Recipes") }
        items(recipes) { RecipeRow(library, it, open, onOpen) }
    }
    if (typed == null && recipes.isEmpty() && colourways.isEmpty()) {
        item {
            Text(
                "Nothing found. Type a full recipe name, such as ${library.name(mapOf("643" to 0.12, "624" to 0.3))} or ${library.name(mapOf("639" to 0.05))}, to get amounts for any mix.",
                Modifier.padding(16.dp),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

@Composable
private fun SearchField(query: String, onChange: (String) -> Unit) = OutlinedTextField(
    value = query,
    onValueChange = onChange,
    modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
    placeholder = { Text("Find or type a recipe") },
    leadingIcon = { Icon(painterResource(R.drawable.ic_search), null) },
    trailingIcon = {
        if (query.isNotEmpty()) IconButton({ onChange("") }) { Icon(painterResource(R.drawable.ic_clear), "Clear search") }
    },
    keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Characters, autoCorrectEnabled = false),
    singleLine = true,
)

/** One layer of the cube: Magenta down, Turquoise across, at the chosen Sun Yellow. */
@Composable
private fun Cube(library: Library, yellow: Double, onYellow: (Double) -> Unit, open: String?, onOpen: (String) -> Unit) {
    Column(Modifier.padding(horizontal = 12.dp, vertical = 12.dp)) {
        Text("Sun Yellow", Modifier.padding(horizontal = 4.dp), style = MaterialTheme.typography.titleMedium)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Library.Y_STEPS.forEach { y ->
                FilterChip(y == yellow, { onYellow(y) }, label = { Text(if (y == 0.0) "none" else "Y" + units(y, library.unit)) })
            }
        }
        Row(Modifier.padding(top = 4.dp)) {
            AxisLabel("", Modifier.width(48.dp))
            Library.MC_STEPS.forEach { AxisLabel("C" + units(it, library.unit), Modifier.weight(1f)) }
        }
        Library.MC_STEPS.forEach { m ->
            Row(verticalAlignment = Alignment.CenterVertically) {
                AxisLabel("M" + units(m, library.unit), Modifier.width(48.dp))
                Library.MC_STEPS.forEach { c ->
                    Box(Modifier.weight(1f), Alignment.Center) {
                        library.cubeAt(m, c, yellow)?.let { CubeCell(library, it, open == RECIPE + it.id, onOpen) }
                    }
                }
            }
        }
        Text(
            "Swatch colours are on-screen guesses, not your dyed swatches.",
            Modifier.padding(4.dp),
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun CubeCell(library: Library, recipe: Recipe, selected: Boolean, onOpen: (String) -> Unit) = Box(
    Modifier
        .fillMaxWidth()
        .background(if (selected) MaterialTheme.colorScheme.primary else Color.Transparent, MaterialTheme.shapes.small)
        .clickable { onOpen(RECIPE + recipe.id) }
        .semantics { contentDescription = recipe.name }
        .padding(vertical = 3.dp),
    Alignment.Center,
) { Bobbin(listOf(library.swatch(recipe.mix)), width = 38.dp) }

@Composable
private fun AxisLabel(text: String, modifier: Modifier) = Text(
    text,
    modifier,
    style = MaterialTheme.typography.labelMedium,
    color = MaterialTheme.colorScheme.onSurfaceVariant,
    textAlign = TextAlign.Center,
    maxLines = 1,
)

@Composable
private fun GroupTitle(text: String) =
    Text(text, Modifier.padding(start = 16.dp, top = 20.dp, bottom = 4.dp), style = MaterialTheme.typography.titleMedium)

@Composable
private fun RecipeRow(library: Library, recipe: Recipe, open: String?, onOpen: (String) -> Unit, note: String? = null) =
    ListRow(listOf(library.swatch(recipe.mix)), recipe.name, note, open == RECIPE + recipe.id) { onOpen(RECIPE + recipe.id) }

@Composable
private fun ColourwayRow(library: Library, c: Colourway, open: String?, onOpen: (String) -> Unit) =
    ListRow(c.slots.map { library.swatch(it.dyes) }, c.name, colourCount(c), open == COLOURWAY + c.name) {
        onOpen(COLOURWAY + c.name)
    }

@Composable
private fun ListRow(swatch: List<Color>, title: String, note: String?, selected: Boolean, onClick: () -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .background(if (selected) MaterialTheme.colorScheme.secondaryContainer else Color.Transparent)
            .clickable(onClick = onClick)
            .heightIn(min = 64.dp)
            .padding(horizontal = 16.dp, vertical = 6.dp),
        horizontalArrangement = Arrangement.spacedBy(14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Bobbin(swatch)
        Column {
            Text(title, style = MaterialTheme.typography.titleMedium)
            if (note != null) Text(note, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
    HorizontalDivider(Modifier.padding(start = 70.dp))
}

fun Library.swatch(mix: Mix) = hexColour(engine.mixColour(mix))

fun colourCount(c: Colourway) = if (c.slots.size == 1) "1 colour" else "${c.slots.size} colours"
