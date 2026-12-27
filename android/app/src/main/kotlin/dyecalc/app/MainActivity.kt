package dyecalc.app

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import dyecalc.app.ui.DyeTheme
import dyecalc.app.ui.RecipesPlace
import dyecalc.core.DosUnit

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val lightBars = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
        enableEdgeToEdge(lightBars, lightBars)
        val library = Library.load(this)
        // The only setting so far. It moves into the settings document once the app saves records.
        val saved = getSharedPreferences("settings", MODE_PRIVATE)
        val savedUnit = DosUnit.entries.find { it.name.lowercase() == saved.getString("dosUnit", null) } ?: DosUnit.PERMILLE
        setContent {
            var unit by remember { mutableStateOf(savedUnit) }
            val named = remember(unit) { library.withUnit(unit) }
            DyeTheme {
                RecipesPlace(named) {
                    unit = it
                    saved.edit().putString("dosUnit", it.name.lowercase()).apply()
                }
            }
        }
    }
}
