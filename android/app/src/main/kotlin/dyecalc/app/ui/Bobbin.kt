package dyecalc.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

fun hexColour(hex: String) = Color(0xFF000000 or hex.removePrefix("#").toLong(16))

/** A swatch on a white card bobbin. Several colours make stripes. A photo can take the window's place later. */
@Composable
fun Bobbin(colours: List<Color>, modifier: Modifier = Modifier, width: Dp = 40.dp) {
    val line = MaterialTheme.colorScheme.outlineVariant
    val unit = width / 8
    Box(
        modifier
            .size(width, width * 1.25f)
            .background(MaterialTheme.colorScheme.surface, RoundedCornerShape(unit * 0.75f))
            .border(1.dp, line, RoundedCornerShape(unit * 0.75f)),
    ) {
        Box(Modifier.align(Alignment.TopCenter).padding(top = unit * 0.75f).size(unit).border(1.dp, line, CircleShape))
        Row(
            Modifier
                .padding(start = unit, end = unit, bottom = unit, top = unit * 2.4f)
                .fillMaxSize()
                .clip(RoundedCornerShape(2.dp)),
        ) {
            colours.forEach { Box(Modifier.weight(1f).fillMaxHeight().background(it)) }
        }
    }
}
