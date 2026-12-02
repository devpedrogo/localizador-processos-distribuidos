import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConsultaProcessos } from './consulta-processos';

describe('ConsultaProcessos', () => {
  let component: ConsultaProcessos;
  let fixture: ComponentFixture<ConsultaProcessos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConsultaProcessos],
    }).compileComponents();

    fixture = TestBed.createComponent(ConsultaProcessos);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
