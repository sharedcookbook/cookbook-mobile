import { Redirect } from "expo-router"
import { useUiStore } from "@/stores/uiStore"

export default function LegacyRecipeImport() {
  const cookbookId = useUiStore((state) => state.selectedCookbookId)
  return (
    <Redirect
      href={cookbookId ? "/(logged-in)/recipe/add-options" : "/(logged-in)/(tabs)/cookbooks"}
    />
  )
}
