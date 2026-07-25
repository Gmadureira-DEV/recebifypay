/**
 * Validação rigorosa de chaves Pix para CPF, CNPJ, E-mail, Telefone e Chave Aleatória (EVP).
 */

export function validateCPF(cpf: string): boolean {
  const clean = cpf.replace(/\D/g, "");
  if (clean.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(clean)) return false;

  let sum = 0;
  let remainder;

  for (let i = 1; i <= 9; i++) {
    sum += parseInt(clean.substring(i - 1, i)) * (11 - i);
  }

  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== parseInt(clean.substring(9, 10))) return false;

  sum = 0;
  for (let i = 1; i <= 10; i++) {
    sum += parseInt(clean.substring(i - 1, i)) * (12 - i);
  }

  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== parseInt(clean.substring(10, 11))) return false;

  return true;
}

export function validateCNPJ(cnpj: string): boolean {
  const clean = cnpj.replace(/\D/g, "");
  if (clean.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(clean)) return false;

  let size = clean.length - 2;
  let numbers = clean.substring(0, size);
  const digits = clean.substring(size);
  let sum = 0;
  let pos = size - 7;

  for (let i = size; i >= 1; i--) {
    sum += parseInt(numbers.charAt(size - i)) * pos--;
    if (pos < 2) pos = 9;
  }

  let result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  if (result !== parseInt(digits.charAt(0))) return false;

  size = size + 1;
  numbers = clean.substring(0, size);
  sum = 0;
  pos = size - 7;

  for (let i = size; i >= 1; i--) {
    sum += parseInt(numbers.charAt(size - i)) * pos--;
    if (pos < 2) pos = 9;
  }

  result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  if (result !== parseInt(digits.charAt(1))) return false;

  return true;
}

export function validateEmail(email: string): boolean {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email.trim());
}

export function validatePhone(phone: string): boolean {
  const clean = phone.replace(/\D/g, "");
  // Aceita celular/fixo com DDD: 10 a 13 dígitos
  return clean.length >= 10 && clean.length <= 13;
}

export function validateEVP(evp: string): boolean {
  const clean = evp.trim();
  // Formato UUID v4 padrão (8-4-4-4-12) ou chave aleatória de 32 a 36 caracteres hexadecimais
  const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
  const hexRegex = /^[0-9a-fA-F]{32,36}$/;
  return uuidRegex.test(clean) || hexRegex.test(clean);
}

export function validatePixKey(type: string, key: string): { valid: boolean; message?: string } {
  const trimmedKey = key ? key.trim() : "";

  if (!trimmedKey) {
    return { valid: false, message: "Informe a chave Pix." };
  }

  switch (type.toLowerCase()) {
    case "cpf": {
      const valid = validateCPF(trimmedKey);
      return {
        valid,
        message: valid ? undefined : "CPF inválido. Verifique os dígitos digitados."
      };
    }
    case "cnpj": {
      const valid = validateCNPJ(trimmedKey);
      return {
        valid,
        message: valid ? undefined : "CNPJ inválido. Verifique o número digitado."
      };
    }
    case "email": {
      const valid = validateEmail(trimmedKey);
      return {
        valid,
        message: valid ? undefined : "E-mail de chave Pix inválido."
      };
    }
    case "telefone":
    case "phone": {
      const valid = validatePhone(trimmedKey);
      return {
        valid,
        message: valid ? undefined : "Telefone inválido. Digite DDD + número (ex: 11999998888)."
      };
    }
    case "aleatoria":
    case "evp": {
      const valid = validateEVP(trimmedKey);
      return {
        valid,
        message: valid ? undefined : "Chave aleatória (EVP) inválida. Informe um código válido."
      };
    }
    default:
      return { valid: true };
  }
}
