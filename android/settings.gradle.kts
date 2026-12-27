pluginManagement {
    repositories {
        google()
        maven("https://maven-central.storage-download.googleapis.com/maven2/") // Google's copy of Maven Central, which sometimes refuses GitHub's shared computers
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositories {
        google()
        maven("https://maven-central.storage-download.googleapis.com/maven2/") // Google's copy of Maven Central, which sometimes refuses GitHub's shared computers
        mavenCentral()
    }
}
rootProject.name = "dye-calculator"
include(":core", ":app")
