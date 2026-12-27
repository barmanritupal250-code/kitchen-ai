import { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { SplashScreen } from './components/layout/SplashScreen';
import { AppShell } from './components/layout/AppShell';
import { ToastHost } from './components/ui/Shared';
import { AuthView } from './components/views/AuthView';
import { OnboardingView } from './components/views/OnboardingView';
import { HomeView } from './components/views/HomeView';
import { VideoFinderView } from './components/views/VideoFinderView';
import { VideoDetailView } from './components/views/VideoDetailView';
import { CookWithIngredientsView } from './components/views/CookWithIngredientsView';
import { AiKitchenHubView } from './components/views/AiKitchenHubView';
import { ScannerView } from './components/views/ScannerView';
import { KitchenView } from './components/views/KitchenView';
import { RecipeGeneratorView } from './components/views/RecipeGeneratorView';
import { RecipesView } from './components/views/RecipesView';
import { RecipeDetailView } from './components/views/RecipeDetailView';
import { CookingModeView } from './components/views/CookingModeView';
import { AssistantView } from './components/views/AssistantView';
import { MealPlannerView } from './components/views/MealPlannerView';
import { ShoppingListView } from './components/views/ShoppingListView';
import { NutritionView } from './components/views/NutritionView';
import { FavoritesView } from './components/views/FavoritesView';
import { ProfileView } from './components/views/ProfileView';
import { SettingsView } from './components/views/SettingsView';
import { HelpSupportView } from './components/views/HelpSupportView';
import { NotificationsView } from './components/views/NotificationsView';
import { AdminView } from './components/views/AdminView';

function KitchenAppInner() {
  const { user, route, authLoading } = useApp();
  const [showSplash, setShowSplash] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  if (showSplash || authLoading) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  if (!user) {
    return (
      <>
        <AuthView onDone={() => setShowOnboarding(true)} />
        <ToastHost />
      </>
    );
  }

  if (showOnboarding && !user.onboardingCompleted) {
    return (
      <>
        <OnboardingView onComplete={() => setShowOnboarding(false)} />
        <ToastHost />
      </>
    );
  }

  const renderRoute = () => {
    switch (route) {
      case 'home':
        return <HomeView />;
      case 'video-finder':
        return <VideoFinderView />;
      case 'video-detail':
        return <VideoDetailView />;
      case 'cook-with-ingredients':
        return <CookWithIngredientsView />;
      case 'ai-hub':
        return <AiKitchenHubView />;
      case 'scanner':
        return <ScannerView />;
      case 'kitchen':
        return <KitchenView />;
      case 'generator':
        return <RecipeGeneratorView />;
      case 'recipes':
        return <RecipesView />;
      case 'recipe-detail':
        return <RecipeDetailView />;
      case 'cooking':
        return <CookingModeView />;
      case 'assistant':
        return <AssistantView />;
      case 'planner':
        return <MealPlannerView />;
      case 'shopping':
        return <ShoppingListView />;
      case 'nutrition':
        return <NutritionView />;
      case 'favorites':
        return <FavoritesView />;
      case 'profile':
        return <ProfileView />;
      case 'settings':
        return <SettingsView />;
      case 'help':
        return <HelpSupportView />;
      case 'notifications':
        return <NotificationsView />;
      case 'admin':
        return <AdminView />;
      default:
        return <HomeView />;
    }
  };

  return (
    <AppShell>
      {renderRoute()}
      <ToastHost />
    </AppShell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <KitchenAppInner />
    </AppProvider>
  );
}
