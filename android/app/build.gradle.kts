plugins {
    id("com.android.application")
    kotlin("plugin.compose")
}

android {
    namespace = "dyecalc.app"
    compileSdk { version = release(37) { minorApiLevel = 1 } }

    defaultConfig {
        applicationId = "io.github.aalandriel.dyecalculator" // never change this: Android would see a different app
        minSdk = 26
        targetSdk = 37
        versionCode = 1
        versionName = "0.1"
    }

    // The key that signs released versions. It comes from outside the repo (see README.md).
    val keyFile = providers.environmentVariable("DYE_KEYSTORE").orNull
    if (keyFile != null) {
        signingConfigs.create("release") {
            storeFile = file(keyFile)
            storePassword = providers.environmentVariable("DYE_KEYSTORE_PASSWORD").get()
            keyAlias = providers.environmentVariable("DYE_KEY_ALIAS").get()
            keyPassword = providers.environmentVariable("DYE_KEYSTORE_PASSWORD").get()
        }
    }

    buildTypes {
        debug {
            // What Android Studio installs over USB. It sits beside the released app with its own data.
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
            manifestPlaceholders["appName"] = "Dye (test)"
        }
        release {
            manifestPlaceholders["appName"] = "Dye calculator"
            signingConfig = signingConfigs.findByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    // The dye, recipe and yarn list is the same file the web app uses.
    sourceSets["main"].assets.directories.add("../../data")

    testOptions.unitTests {
        isIncludeAndroidResources = true
        all {
            it.systemProperty("robolectric.graphicsMode", "NATIVE")
            // Robolectric downloads Android itself; same copy of Maven Central as in settings.gradle.kts.
            it.systemProperty("robolectric.dependency.repo.url", "https://maven-central.storage-download.googleapis.com/maven2")
        }
    }
}

dependencies {
    implementation(project(":core"))
    implementation(platform("androidx.compose:compose-bom:2026.12.00"))
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.activity:activity-compose:1.13.1")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.13.0")
    debugImplementation("androidx.compose.ui:ui-tooling")
    debugImplementation("androidx.compose.ui:ui-test-manifest")

    testImplementation(platform("androidx.compose:compose-bom:2026.12.00"))
    testImplementation("androidx.compose.ui:ui-test-junit4")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.robolectric:robolectric:4.18.1")
}
