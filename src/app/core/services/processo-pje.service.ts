import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment.development';
import {
  ProcessosDistribuidosResponse,
  QuantidadePorMesResponse
} from '../models/processo-distribuido.model';

@Injectable({
  providedIn: 'root'
})
export class ProcessoPjeService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.pjeApiUrl;

  /**
   * Busca os processos distribuídos em uma data específica.
   * @param data Formato YYYY-MM-DD (ex: '2026-01-12')
   */
  buscarProcessosPorData(data: string): Observable<ProcessosDistribuidosResponse> {
    const params = new HttpParams().set('data', data);
    return this.http.get<ProcessosDistribuidosResponse>(
      `${this.baseUrl}/processosDistribuidos`,
      { params }
    );
  }

  /**
   * Busca a quantidade de processos distribuídos por dia em um mês/ano.
   * @param ano Ex: 2026
   * @param mes Número de 1 a 12 (sem zero à esquerda)
   */
  buscarQuantidadePorMes(ano: number, mes: number): Observable<QuantidadePorMesResponse> {
    const params = new HttpParams()
      .set('ano', ano.toString())
      .set('mes', mes.toString());

    return this.http.get<QuantidadePorMesResponse>(
      `${this.baseUrl}/quantidadeProcessosDistribuidosPorDia`,
      { params }
    );
  }
}
