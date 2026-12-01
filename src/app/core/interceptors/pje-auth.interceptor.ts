import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment.development';

export const pjeAuthInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.includes('/pje/seam/resource/rest')) {
    return next(req);
  }

  const { login, senha } = environment.pjeAuth;

  // Opção A: Headers customizados (login e senha)
  const authReq = req.clone({
    setHeaders: {
      login: login,
      senha: senha
    }
  });

  /* Opção B: Caso o endpoint exija HTTP Basic Auth, use este bloco no lugar da Opção A:
  const basicToken = btoa(`${login}:${senha}`);
  const authReq = req.clone({
    setHeaders: {
      Authorization: `Basic ${basicToken}`
    }
  });
  */

  return next(authReq);
};
