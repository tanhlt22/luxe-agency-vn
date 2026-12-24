import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { GuideEdition, GUIDES } from './guide-data';

@Component({
  selector: 'app-guide-page',
  imports: [RouterLink],
  templateUrl: './guide-page.html',
})
export class GuidePage {
  readonly editions: { key: GuideEdition; label: string; hint: string }[] = [
    { key: 'event', label: 'Bản Sự Kiện', hint: 'Tiệc cưới, sự kiện' },
    { key: 'base', label: 'Phòng Base', hint: 'Quán, phòng chụp' },
    { key: 'vintage', label: 'Phòng Vintage', hint: 'Phòng chụp kiểu cổ điển' },
  ];

  private readonly param = toSignal(inject(ActivatedRoute).paramMap.pipe(map((p) => p.get('edition'))));

  readonly current = computed(() => this.editions.find((e) => e.key === this.param()) ?? this.editions[0]);
  readonly groups = computed(() => GUIDES[this.current().key]);

  scrollToGroup(index: number): void {
    document.getElementById('nhom-' + index)?.scrollIntoView({ behavior: 'smooth' });
  }
}
