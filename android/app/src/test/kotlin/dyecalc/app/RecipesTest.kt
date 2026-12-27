package dyecalc.app

import android.graphics.Bitmap
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextReplacement
import java.io.File
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** Drives the real screens without a phone. Pictures land in app/build/screenshots. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w393dp-h852dp-xhdpi")
class RecipesTest {
    @get:Rule val app = createAndroidComposeRule<MainActivity>()

    private fun picture(name: String) {
        val file = File("build/screenshots/$name.png").apply { parentFile!!.mkdirs() }
        file.outputStream().use { app.onRoot().captureToImage().asAndroidBitmap().compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    @Test fun `a cube recipe shows the ml to pour and follows the yarn weight`() {
        picture("phone-cube")
        app.onNodeWithContentDescription("M1 C4 Y1").performClick()
        app.onNodeWithText("80 ml").assertIsDisplayed() // from 0.5 % stock: 400 ml of main stock is outside the comfortable range
        picture("phone-recipe")
        app.onNode(hasSetTextAction()).performTextReplacement("50")
        app.onNodeWithText("40 ml").assertIsDisplayed()
        app.onNode(hasSetTextAction()).performTextReplacement("0")
        app.onNodeWithText("Type a weight above 0.").assertIsDisplayed()
        app.activityRule.scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }
        app.onNodeWithText("Colourways").assertIsDisplayed()
    }

    @Test fun `any mix can be typed as a name`() {
        app.onNode(hasSetTextAction()).performTextInput("m1,2 jb0.5")
        app.onNodeWithText("not in your list", useUnmergedTree = true).assertIsDisplayed()
        picture("phone-search")
        app.onNodeWithText("M1.2 JB0.5", useUnmergedTree = true).performClick()
        app.onNodeWithText("Stock to mix, if you have none left").performScrollTo().assertIsDisplayed()
    }

    @Test fun `the DOS unit can be switched and is remembered`() {
        app.onNodeWithContentDescription("Settings").performClick()
        picture("phone-settings")
        app.onNodeWithText("DOS %").performClick()
        app.onNodeWithText("0.1 % Magenta is M0.1", substring = true).assertIsDisplayed()
        app.activityRule.scenario.recreate()
        app.onNodeWithText("0.1 % Magenta is M0.1", substring = true).assertIsDisplayed()
        app.onNodeWithContentDescription("Back to recipes").performClick()
        picture("phone-cube-percent")
        app.onNodeWithContentDescription("M0.1 C0.4 Y0.1").performClick()
        app.onNodeWithText("80 ml").assertIsDisplayed() // the unit never changes the amounts
        app.onNodeWithText("Magenta, 0.1 %", substring = true).assertIsDisplayed()
    }

    @Test fun `a colourway lists every colour`() {
        app.onNodeWithText("Colourways").performClick()
        picture("phone-colourways")
        app.onNodeWithText("1_1", useUnmergedTree = true).performClick()
        app.onNodeWithText("Colour 6", substring = true).performScrollTo().assertIsDisplayed()
        picture("phone-colourway")
    }

    @Test @Config(qualifiers = "w1280dp-h800dp-land-mdpi")
    fun `a tablet shows the list and the recipe together`() {
        app.onNodeWithContentDescription("M1 C4 Y1").performClick()
        app.onNodeWithText("Cube").assertIsDisplayed()
        app.onNodeWithText("80 ml").assertIsDisplayed()
        picture("tablet")
    }

    @Test @Config(qualifiers = "w360dp-h740dp-xhdpi", fontScale = 1.3f)
    fun `large text on a small phone`() {
        picture("small-cube")
        app.onNodeWithContentDescription("M1 C4 Y1").performClick()
        picture("small-recipe")
    }
}
