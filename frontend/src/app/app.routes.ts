import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';

// Every feature is a lazy-loaded standalone component – no NgModules anywhere.
export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign in',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login').then(m => m.Login),
  },
  {
    // Everything else needs a signed-in user.
    path: '',
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Dashboard',
        loadComponent: () => import('./features/dashboard/dashboard').then(m => m.Dashboard),
      },
      {
        path: 'appointments',
        title: 'Appointments',
        loadComponent: () => import('./features/appointments/appointments').then(m => m.Appointments),
      },
      {
        path: 'feeding',
        title: 'Pump & feeding',
        loadComponent: () => import('./features/feeding/feeding').then(m => m.Feeding),
      },
      {
        path: 'medication',
        title: 'Medication',
        loadComponent: () => import('./features/medication/medication').then(m => m.MedicationPage),
      },
      {
        path: 'questions',
        title: 'Questions',
        loadComponent: () => import('./features/questions/questions').then(m => m.Questions),
      },
      {
        path: 'growth',
        title: 'Growth & vitals',
        loadComponent: () => import('./features/growth/growth').then(m => m.Growth),
      },
      {
        path: 'episodes',
        title: 'Symptom log',
        loadComponent: () => import('./features/episodes/episodes').then(m => m.Episodes),
      },
      {
        path: 'reports',
        title: 'Reports',
        loadComponent: () => import('./features/reports/reports').then(m => m.Reports),
      },
      {
        path: 'care-team',
        title: 'Care team',
        loadComponent: () => import('./features/care-team/care-team').then(m => m.CareTeam),
      },
      {
        path: 'milestones',
        title: 'Milestones',
        loadComponent: () => import('./features/milestones/milestones').then(m => m.Milestones),
      },
      {
        path: 'emergency',
        title: 'Emergency card',
        loadComponent: () => import('./features/emergency/emergency').then(m => m.Emergency),
      },
      {
        path: 'settings',
        title: 'Settings',
        loadComponent: () => import('./features/settings/settings').then(m => m.Settings),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
