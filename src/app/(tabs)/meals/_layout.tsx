import { Stack } from 'expo-router';

export default function MealsLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Meals', headerShown: false }} />
      <Stack.Screen name="targets" options={{ title: 'Nutrition Target' }} />
      <Stack.Screen name="slots" options={{ title: 'Meal Times' }} />
      <Stack.Screen name="generate/index" options={{ title: 'Generate Meals' }} />
      <Stack.Screen name="generate/fridge-scan" options={{ title: 'Scan Fridge' }} />
      <Stack.Screen name="generate/fridge-review" options={{ title: 'Review Ingredients' }} />
      <Stack.Screen name="generate/results" options={{ title: "Today's Meals" }} />
      <Stack.Screen name="library/index" options={{ title: 'Recipe Library' }} />
      <Stack.Screen name="library/add" options={{ title: 'Add Recipe' }} />
      <Stack.Screen name="[recipeId]/index" options={{ title: 'Recipe' }} />
      <Stack.Screen name="[recipeId]/edit" options={{ title: 'Edit Recipe' }} />
      <Stack.Screen name="[recipeId]/assign" options={{ title: 'Add to Today' }} />
      <Stack.Screen
        name="[recipeId]/cook"
        options={{
          title: 'Cook Mode',
          headerShown: false,
          presentation: 'fullScreenModal',
          gestureEnabled: false,
        }}
      />
    </Stack>
  );
}
