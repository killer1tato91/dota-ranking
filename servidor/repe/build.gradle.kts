plugins { application }
java { toolchain { languageVersion.set(JavaLanguageVersion.of(21)) } }
repositories { mavenCentral() }
dependencies { implementation("com.skadistats:clarity:5.2.1"); implementation("ch.qos.logback:logback-classic:1.5.32"); annotationProcessor("com.skadistats:clarity:5.2.1") }
application { mainClass.set("Repe"); applicationDefaultJvmArgs = listOf("-Xmx4g") }
