import { Component, signal, computed } from '@angular/core';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Header } from './layout/header/header';
import { Footer } from './layout/footer/footer';
import { filter } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer, CommonModule],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('Pica&Event');
  protected showHeader = signal(true);
  protected showFooter = signal(true);

  constructor(private router: Router) {
    // Trước khi điều hướng xong, để header không nháy lên ở trang xem ảnh
    this.syncShell(window.location.pathname);
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd)
    ).subscribe((e: any) => {
      this.syncShell(e.urlAfterRedirects || e.url);
    });
  }

  /** Khách xem ảnh và chủ máy không thấy menu dẫn vào web chính. */
  private syncShell(url: string) {
    const standalone = /^\/(event|may|superadmin)(\/|\?|#|$)/.test(url);
    this.showHeader.set(!standalone);
    this.showFooter.set(!standalone);
  }
}
