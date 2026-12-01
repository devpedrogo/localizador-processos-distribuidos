import { Component, OnInit, inject, signal } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { ProcessoPjeService } from './core/services/processo-pje.service';
import {
  ProcessoDistribuido,
  QuantidadeDia
} from './core/models/processo-distribuido.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [JsonPipe],
  template: `
    <div style="padding: 24px; font-family: sans-serif;">
      <h2>Teste de Integração - API PJe TRE-SE</h2>

      @if (carregando()) {
        <p>Carregando dados...</p>
      } @else if (erro()) {
        <p style="color: red;">{{ erro() }}</p>
      } @else {
        <h3>Dias com distribuição em Jan/2026 ({{ diasMes().length }} dias):</h3>
        <pre>{{ diasMes() | json }}</pre>

        <h3>Processos em 12/01/2026 (Total: {{ processos().length }}):</h3>
        @for (proc of processos(); track proc.id) {
          <div style="border: 1px solid #ccc; padding: 12px; margin-bottom: 8px; border-radius: 6px;">
            <strong>{{ proc.classe.descricao }} Nº {{ proc.numero }}</strong><br />
            <span>Origem: {{ proc.origem }} | Relator: {{ proc.relator }}</span><br />
            <small>Assunto: {{ proc.assunto }}</small>
          </div>
        }
      }
    </div>
  `
})
export class App implements OnInit {
  private readonly pjeService = inject(ProcessoPjeService);

  processos = signal<ProcessoDistribuido[]>([]);
  diasMes = signal<QuantidadeDia[]>([]);
  carregando = signal<boolean>(true);
  erro = signal<string | null>(null);

  ngOnInit(): void {
    this.pjeService.buscarQuantidadePorMes(2026, 1).subscribe({
      next: (res) => this.diasMes.set(res.distribuidos),
      error: (err) => {
        console.error('Erro ao buscar quantidades do mês:', err);
        this.erro.set('Falha ao consultar quantidades do mês.');
      }
    });

    this.pjeService.buscarProcessosPorData('2026-01-12').subscribe({
      next: (res) => {
        this.processos.set(res.processos);
        this.carregando.set(false);
      },
      error: (err) => {
        console.error('Erro ao buscar processos:', err);
        this.erro.set('Falha ao consultar processos distribuídos.');
        this.carregando.set(false);
      }
    });
  }
}
