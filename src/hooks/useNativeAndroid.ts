import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { AppRoute } from '../types/models';

const PRIMARY_ROUTES = new Set<AppRoute>(['home', 'reports', 'together', 'more']);

export function useNativeAndroid(route: AppRoute, onNavigate: (next: AppRoute) => void) {
  // Configure Android status bar and hide native splash screen once app mounts
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    void StatusBar.setBackgroundColor({ color: '#172554' }).catch(() => {});
    void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    void SplashScreen.hide().catch(() => {});
  }, []);

  // Handle Android hardware / gesture back button cleanly inside the app
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let handle: { remove: () => Promise<void> } | null = null;
    void CapApp.addListener('backButton', ({ canGoBack }) => {
      if (!PRIMARY_ROUTES.has(route)) {
        onNavigate('home');
      } else if (route !== 'home') {
        onNavigate('home');
      } else if (canGoBack) {
        window.history.back();
      } else {
        void CapApp.exitApp();
      }
    }).then((h) => {
      handle = h;
    });

    return () => {
      if (handle) void handle.remove();
    };
  }, [route, onNavigate]);
}
