import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { AdminCountersService } from '../../core/admin-counters.service';
import { ConfigService } from '../../core/config.service';

const MINI_KEY = 'adm.menu.mini';
function readMini(): boolean { try { return localStorage.getItem(MINI_KEY) === '1'; } catch { return false; } }

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  host: { '(document:keydown.escape)': 'menu.set(false)' },
  template: `
    <div class="adm" [class.open]="menu()" [class.mini]="mini()" (click)="counters.unlock(); foldOnEmptyClick($event)">
      <header class="adm-top">
        <button class="adm-burger" type="button" (click)="menu.set(!menu())" aria-label="Ouvrir le menu" aria-controls="adm-side" [attr.aria-expanded]="menu()">☰</button>
        @if (cfg.logoUrl(); as logo) { <img class="adm-logo" [src]="logo" alt="" /> }
        <strong class="adm-title">{{ cfg.shopName() }}</strong>
        @if (auth.can('orders.view', 'messages', 'reviews', 'customers.reset')) {
          <a class="adm-bell" [class.ring]="counters.ringing()" routerLink="/admin/notifications" [attr.aria-label]="c().unreadNotifications + ' notifications non lues'">
            🔔 @if (c().unreadNotifications > 0) { <span class="bell-count" [class.pulse]="counters.ringing()">{{ c().unreadNotifications }}</span> }
          </a>
        }
      </header>
      <!-- Mobile : fond flouté, un appui dessus (ou Échap) ferme le menu. -->
      <button class="adm-scrim" type="button" tabindex="-1" aria-hidden="true" (click)="menu.set(false)"></button>
      <aside class="adm-side" id="adm-side">
        <div class="adm-brand">
          @if (cfg.logoUrl(); as logo) { <img class="adm-logo" [src]="logo" [alt]="'Logo ' + cfg.shopName()" /> }
          @else { <span class="brand-mark" aria-hidden="true">{{ cfg.shopName().charAt(0) }}</span> }
          <div class="nav-lbl"><strong>{{ cfg.shopName() }}</strong><small>Administration</small></div>
          <button class="adm-fold" type="button" (click)="toggleMini()" aria-controls="adm-side" [attr.aria-expanded]="!mini()" [attr.aria-label]="mini() ? 'Dérouler le menu' : 'Replier le menu'" [attr.title]="mini() ? 'Dérouler le menu' : 'Replier le menu'">
            <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 6-6 6 6 6M19 6l-6 6 6 6"/></svg></button>
          <button class="adm-close" type="button" (click)="menu.set(false)" aria-label="Fermer le menu">
            <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        </div>
        <nav aria-label="Administration" (click)="menu.set(false)">
          <!-- Chaque lien n'apparaît qu'avec la permission correspondante (le serveur revérifie toujours). -->
          @if (auth.can('orders.view', 'messages', 'stats', 'reviews', 'customers.reset')) { <span class="adm-nav-label">Activité</span> }
          @if (auth.can('orders.view')) {
            <a routerLink="/admin/dashboard" routerLinkActive="on" [attr.title]="mini() ? 'Tableau de bord' : null"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13h6V4H4v9Zm0 7h6v-4H4v4Zm10 0h6v-9h-6v9Zm0-16v4h6V4h-6Z"/></svg><span class="nav-lbl">Tableau de bord</span></a>
            <a routerLink="/admin/commandes" routerLinkActive="on" [attr.title]="mini() ? 'Commandes' : null"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg><span class="nav-lbl">Commandes</span> @if (c().todoOrders > 0) { <span class="pill">{{ c().todoOrders }}</span> }</a>
          }
          @if (auth.can('orders.view', 'messages', 'reviews', 'customers.reset')) {
            <a routerLink="/admin/notifications" routerLinkActive="on" [attr.title]="mini() ? 'Notifications' : null"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z"/><path d="M10 19a2 2 0 0 0 4 0"/></svg><span class="nav-lbl">Notifications</span> @if (c().unreadNotifications > 0) { <span class="pill hot" [class.pulse]="counters.ringing()">{{ c().unreadNotifications }}</span> }</a>
          }
          @if (auth.can('messages')) { <a routerLink="/admin/messages" routerLinkActive="on" [attr.title]="mini() ? 'Messages' : null"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.8 7L3 21l2-5.5A8 8 0 1 1 21 12Z"/></svg><span class="nav-lbl">Messages</span> @if (c().newMessages > 0) { <span class="pill hot">{{ c().newMessages }}</span> }</a> }
          @if (auth.can('customers.reset')) { <a routerLink="/admin/mots-de-passe" routerLinkActive="on" [attr.title]="mini() ? 'Mots de passe' : null"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span class="nav-lbl">Mots de passe</span> @if ((c().pendingResets ?? 0) > 0) { <span class="pill hot">{{ c().pendingResets }}</span> }</a> }
          @if (auth.can('reviews')) { <a routerLink="/admin/avis" routerLinkActive="on" [attr.title]="mini() ? 'Avis clients' : null"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8L3.6 9.6l5.8-.8L12 3.5Z"/></svg><span class="nav-lbl">Avis clients</span> @if ((c().pendingReviews ?? 0) > 0) { <span class="pill hot">{{ c().pendingReviews }}</span> }</a> }
          @if (auth.can('stats')) { <a routerLink="/admin/statistiques" routerLinkActive="on" [attr.title]="mini() ? 'Statistiques' : null"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/></svg><span class="nav-lbl">Statistiques</span></a> }
          @if (auth.can('products', 'stock')) { <span class="adm-nav-label">Boutique</span> }
          @if (auth.can('stock')) { <a routerLink="/admin/stock" routerLinkActive="on" [attr.title]="mini() ? 'Stock' : null"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/></svg><span class="nav-lbl">Stock</span></a> }
          @if (auth.can('products')) {
            <a routerLink="/admin/produits" routerLinkActive="on" [attr.title]="mini() ? 'Articles' : null"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg><span class="nav-lbl">Articles</span></a>
            <a routerLink="/admin/categories" routerLinkActive="on" [attr.title]="mini() ? 'Catégories de produits' : null"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/></svg><span class="nav-lbl">Catégories de produits</span></a>
          }
          @if (auth.can('team', 'settings')) { <span class="adm-nav-label">Gestion</span> }
          @if (auth.can('team')) { <a routerLink="/admin/equipe" routerLinkActive="on" [attr.title]="mini() ? 'Équipe' : null"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 19a4 4 0 0 0-8 0"/><circle cx="12" cy="8" r="3"/><path d="M20 19a3.5 3.5 0 0 0-3-3.400M4 19a3.500 3.500 0 0 1 3-3.400"/></svg><span class="nav-lbl">Équipe</span></a> }
          @if (auth.can('settings')) { <a routerLink="/admin/reglages" routerLinkActive="on" [attr.title]="mini() ? 'Réglages' : null"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4"/></svg><span class="nav-lbl">Réglages</span></a> }
        </nav>
        <div class="adm-foot">
          <a class="adm-shop" href="/" target="_blank" rel="noopener" [attr.title]="mini() ? 'Voir la boutique' : null"><span class="nav-lbl">Voir la boutique</span>
            <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>
          <button type="button" class="bell-btn" [class.ring]="counters.ringing()" (click)="counters.toggleSound(); $event.stopPropagation()" [attr.aria-pressed]="counters.soundEnabled()" [attr.title]="mini() ? (counters.soundEnabled() ? 'Son activé' : 'Son coupé') : null">{{ counters.soundEnabled() ? '🔔' : '🔕' }} <span class="nav-lbl">{{ counters.soundEnabled() ? 'Son activé' : 'Son coupé' }}</span></button>
          <div class="adm-user">
            <span class="adm-avatar" aria-hidden="true">{{ (auth.user()?.name || '?').charAt(0) }}</span>
            <span class="small nav-lbl">{{ auth.user()?.name }}<br /><span class="adm-role">{{ auth.user()?.roleName }}</span></span>
          </div>
          <button class="btn ghost sm adm-out" type="button" (click)="logout()" [attr.title]="mini() ? 'Déconnexion' : null">
            <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9"/></svg><span class="nav-lbl">Déconnexion</span></button>
        </div>
      </aside>
      <main class="adm-main"><router-outlet /></main>
    </div>`,
})
export class AdminShell implements OnInit, OnDestroy {
  auth = inject(AuthService);
  cfg = inject(ConfigService);
  counters = inject(AdminCountersService);
  private router = inject(Router);
  /** Mobile : menu ouvert par-dessus la page. */
  menu = signal(false);
  /** Ordinateur : menu replié (icônes seules). Déroulé par défaut, choix mémorisé sur l'appareil. */
  mini = signal(readMini());
  c = this.counters.counters;
  toggleMini() {
    this.mini.set(!this.mini());
    try { localStorage.setItem(MINI_KEY, this.mini() ? '1' : '0'); } catch { /* stockage indisponible */ }
  }
  /**
   * Ordinateur : un clic dans un espace vide de la page replie le menu (pas sur un lien, un bouton, un champ ou une
   * fenêtre, ni pendant une sélection de texte). Non mémorisé : seul le bouton change le réglage de l'appareil.
   */
  foldOnEmptyClick(e: MouseEvent) {
    const el = e.target as HTMLElement;
    if (this.mini() || !el.isConnected || !matchMedia('(min-width: 861px)').matches) return;
    if (el.closest('.adm-side, .adm-top, .modal-backdrop, .modal, a, button, input, select, textarea, label, summary, option, [role="dialog"], [contenteditable]')) return;
    if (getComputedStyle(el).cursor === 'pointer' || getSelection()?.toString()) return;
    this.mini.set(true);
  }
  ngOnInit() { this.counters.start(); }
  ngOnDestroy() { this.counters.stop(); }
  async logout() { this.counters.stop(); await this.auth.logout(); await this.router.navigate(['/admin/login']); }
}
