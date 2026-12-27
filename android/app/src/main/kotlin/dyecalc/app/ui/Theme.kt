package dyecalc.app.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

// The same colours as the web app: white, cool grey and one accent, the purple marker on the swatch bobbins.
// Light only, on purpose.
private val colours = lightColorScheme(
    primary = Color(0xFF5B2D91),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFF2ECF9),
    onPrimaryContainer = Color(0xFF4A2377),
    secondaryContainer = Color(0xFFF2ECF9), // selected chips and rows
    onSecondaryContainer = Color(0xFF4A2377),
    background = Color(0xFFF2F3F5),
    onBackground = Color(0xFF1B1F24),
    surface = Color.White,
    onSurface = Color(0xFF1B1F24),
    onSurfaceVariant = Color(0xFF586069),
    surfaceContainer = Color.White,
    surfaceContainerHigh = Color.White,
    outline = Color(0xFF8A929B),
    outlineVariant = Color(0xFFD8DCE0),
    error = Color(0xFF9A4A12), // amounts that are hard to measure
    errorContainer = Color(0xFFFBF1E8),
)

private val base = Typography()
private fun TextStyle.figures() = copy(fontFeatureSettings = "tnum") // digits line up in columns

private val type = Typography(
    headlineLarge = base.headlineLarge.figures().copy(fontSize = 34.sp, fontWeight = FontWeight.Bold), // ml to pour
    headlineSmall = base.headlineSmall.figures().copy(fontWeight = FontWeight.Bold),
    titleLarge = base.titleLarge.copy(fontWeight = FontWeight.Bold),
    titleMedium = base.titleMedium.figures().copy(fontWeight = FontWeight.SemiBold),
    bodyLarge = base.bodyLarge.figures(),
    bodyMedium = base.bodyMedium.figures(),
    labelLarge = base.labelLarge.figures(),
    labelMedium = base.labelMedium.figures(),
)

@Composable
fun DyeTheme(content: @Composable () -> Unit) = MaterialTheme(colorScheme = colours, typography = type, content = content)
