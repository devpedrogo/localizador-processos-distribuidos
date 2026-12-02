import {
  AfterViewInit,
  Component,
  DestroyRef,
  OnInit,
  ViewChild,
  ViewEncapsulation,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatCalendar, MatCalendarCellCssClasses, MatCalendarView, MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';

import { ProcessoPjeService } from '../../../core/services/processo-pje.service';
import {
  Advogado,
  ProcessoDistribuido,
  QuantidadeDia
} from '../../../core/models/processo-distribuido.model';

@Component({
  imports: [
    CommonModule,
    DatePipe,
    MatDatepickerModule,
    MatNativeDateModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule
  ],
  selector: 'app-consulta-processos',
  styleUrl: './consulta-processos.scss',
  templateUrl: './consulta-processos.html',
  encapsulation: ViewEncapsulation.None // Necessário para estilizar as células internas do mat-calendar
})
export class ConsultaProcessos implements OnInit, AfterViewInit{
  private readonly pjeService = inject(ProcessoPjeService);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild(MatCalendar) calendar?: MatCalendar<Date>;

  // Estado de datas e navegação do calendário
  dataSelecionada = signal<Date | null>(null);
  dataConsultada = signal<Date | null>(null);
  viewAtual = signal<MatCalendarView>('month');
  mesAnoAtivo = signal<{ ano: number; mes: number }>({
    ano: new Date().getFullYear(),
    mes: new Date().getMonth() + 1
  });

  // Estado dos dados da API
  processos = signal<ProcessoDistribuido[]>([]);
  diasComDistribuicao = signal<Map<number, number>>(new Map());
  carregando = signal<boolean>(false);
  erro = signal<string | null>(null);

  // Controle de cards recolhidos e acessibilidade
  cardsRecolhidos = signal<Set<number>>(new Set());
  escalaFonte = signal<number>(100);

  // Data por extenso formatada
  dataConsultadaExtenso = computed(() => {
    const data = this.dataConsultada();
    if (!data) {
      return 'Selecione uma data destacada no calendário';
    }

    const formatada = new Intl.DateTimeFormat('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(data);

    return formatada.charAt(0).toUpperCase() + formatada.slice(1);
  });

  // Regra de negócio: habilita para clique SOMENTE os dias que possuem processos
  // Libera livremente a seleção de anos e meses; restringe apenas os dias
  dateFilter = computed(() => {
    if (this.viewAtual() !== 'month') {
      return () => true;
    }

    const diasMap = this.diasComDistribuicao();
    const { ano, mes } = this.mesAnoAtivo();

    return (cellDate: Date | null): boolean => {
      if (!cellDate) return false;
      const mesmoMes =
        cellDate.getMonth() === mes - 1 && cellDate.getFullYear() === ano;
      return mesmoMes && diasMap.has(cellDate.getDate());
    };
  });

  // Sinalização visual no calendário para os dias com processos
  // Aplica o destaque visual exclusivamente nas células de dia (view === 'month')
  dateClass = computed(() => {
    const diasMap = this.diasComDistribuicao();
    const { ano, mes } = this.mesAnoAtivo();

    return (cellDate: Date, view: MatCalendarView): MatCalendarCellCssClasses => {
      if (view !== 'month') {
        return '';
      }

      const mesmoMes =
        cellDate.getMonth() === mes - 1 && cellDate.getFullYear() === ano;
      return mesmoMes && diasMap.has(cellDate.getDate()) ? 'dia-com-processo' : '';
    };
  });

  ngOnInit(): void {
    const hoje = new Date();
    this.carregarDiasDoMes(hoje.getFullYear(), hoje.getMonth() + 1, true);
  }

  ngAfterViewInit(): void {
    // Detecta troca de mês/ano nas setas do MatCalendar
    this.calendar?.stateChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!this.calendar) return;
        const active = this.calendar.activeDate;
        const ano = active.getFullYear();
        const mes = active.getMonth() + 1;
        const atual = this.mesAnoAtivo();

        if (ano !== atual.ano || mes !== atual.mes) {
          this.mesAnoAtivo.set({ ano, mes });
          this.carregarDiasDoMes(ano, mes, false);
        }
      });
  }

  onViewChanged(view: MatCalendarView): void {
    this.viewAtual.set(view);
  }

  onSelecionarData(novaData: Date | null): void {
    if (!novaData || !this.isDiaComProcesso(novaData)) {
      return;
    }

    this.dataSelecionada.set(novaData);
    this.consultarProcessos(novaData);
  }

  private isDiaComProcesso(data: Date): boolean {
    const { ano, mes } = this.mesAnoAtivo();
    const mesmoMes = data.getMonth() === mes - 1 && data.getFullYear() === ano;
    return mesmoMes && this.diasComDistribuicao().has(data.getDate());
  }

  private consultarProcessos(data: Date): void {
    const dataIso = this.formatarParaIso(data);

    this.carregando.set(true);
    this.erro.set(null);
    this.dataConsultada.set(data);
    this.cardsRecolhidos.set(new Set());

    this.pjeService.buscarProcessosPorData(dataIso).subscribe({
      next: (res) => {
        this.processos.set(res.processos ?? []);
        this.carregando.set(false);
      },
      error: (err) => {
        console.error('Erro ao buscar processos:', err);
        this.erro.set('Não foi possível consultar os processos para a data selecionada.');
        this.processos.set([]);
        this.carregando.set(false);
      }
    });
  }

  private carregarDiasDoMes(
    ano: number,
    mes: number,
    selecionarInicial: boolean
  ): void {
    // Limpa os dias do mês anterior enquanto carrega o novo mês
    this.diasComDistribuicao.set(new Map());

    this.pjeService.buscarQuantidadePorMes(ano, mes).subscribe({
      next: (res) => {
        const mapa = new Map<number, number>();
        (res.distribuidos ?? []).forEach((item: QuantidadeDia) => {
          if (item.quantidade > 0) {
            mapa.set(item.dia, item.quantidade);
          }
        });

        this.diasComDistribuicao.set(mapa);
        this.calendar?.updateTodaysDate();

        if (selecionarInicial && mapa.size > 0) {
          const hoje = new Date();
          const diaInicial = mapa.has(hoje.getDate())
            ? hoje.getDate()
            : Math.max(...mapa.keys());

          const dataInicial = new Date(ano, mes - 1, diaInicial);
          this.dataSelecionada.set(dataInicial);
          this.consultarProcessos(dataInicial);
        }
      },
      error: (err) => console.error('Erro ao buscar dias com distribuição:', err)
    });
  }

  obterAdvogadosUnicos(processo: ProcessoDistribuido): Advogado[] {
    const mapaAdvogados = new Map<number, Advogado>();

    for (const parte of processo.partes ?? []) {
      for (const integrante of parte.integrantes ?? []) {
        for (const adv of integrante.advogados ?? []) {
          if (!mapaAdvogados.has(adv.id)) {
            mapaAdvogados.set(adv.id, adv);
          }
        }
      }
    }

    return Array.from(mapaAdvogados.values());
  }

  formatarIntegrantes(integrantes: { nome: string }[]): string {
    return integrantes.map((i) => i.nome).join(', ');
  }

  alternarCard(id: number): void {
    const atual = new Set(this.cardsRecolhidos());
    if (atual.has(id)) {
      atual.delete(id);
    } else {
      atual.add(id);
    }
    this.cardsRecolhidos.set(atual);
  }

  isRecolhido(id: number): boolean {
    return this.cardsRecolhidos().has(id);
  }

  alterarFonte(delta: number): void {
    const novaEscala =
      delta === 0 ? 100 : Math.min(125, Math.max(85, this.escalaFonte() + delta));
    this.escalaFonte.set(novaEscala);
    document.documentElement.style.fontSize = `${novaEscala}%`;
  }

  private formatarParaIso(date: Date): string {
    const ano = date.getFullYear();
    const mes = String(date.getMonth() + 1).padStart(2, '0');
    const dia = String(date.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }

}
