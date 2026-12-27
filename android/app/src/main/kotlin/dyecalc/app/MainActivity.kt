package dyecalc.app

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import dyecalc.app.ui.DyeTheme
import dyecalc.app.ui.RecipesPlace

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val lightBars = SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
        enableEdgeToEdge(lightBars, lightBars)
        val library = Library.load(this)
        setContent {
            DyeTheme { RecipesPlace(library) }
        }
    }
}
