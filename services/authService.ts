
import { User, Role } from '../types';
import { postRequest } from './config';

export const authService = {
  async login(email: string, password: string): Promise<User> {
    const result = await postRequest({
      action: 'login',
      email: email.trim().toLowerCase(),
      password: password.trim()
    });

    const rawRole = String(result.user.rol || 'Agente').toUpperCase();
    const role: Role = rawRole.includes('RESPONSABLE') ? 'RESPONSABLE' : 'AGENTE';

    return {
      uid: result.user.email,
      email: result.user.email,
      displayName: `${result.user.nombre} ${result.user.apellido}`,
      role: role
    };
  },

  async register(data: any): Promise<void> {
    await postRequest({
      action: 'register',
      nombre: data.nombre,
      apellido: data.apellido,
      mail: data.mail.trim().toLowerCase(),
      contraseña: data.contraseña.trim(),
      rol: data.rol
    });
  }
};
