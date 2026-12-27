// Ordningen är viktig: den delade koden läser localStorage när modulerna laddas.
import "expo-sqlite/localStorage/install";
import "./src/boot";
import "expo-router/entry";
