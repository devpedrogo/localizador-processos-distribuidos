import { Component } from '@angular/core';
import { ConsultaProcessos } from './features/consulta/consulta-processos/consulta-processos';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ConsultaProcessos],
  template: `<app-consulta-processos />`
})
export class App {}
