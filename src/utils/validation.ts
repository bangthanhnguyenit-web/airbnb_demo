const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^(0|\+84)[0-9]{8,10}$/;

export const isValidEmail = (email: string): boolean => EMAIL_REGEX.test(email.trim());

export const isValidPhone = (phone: string): boolean =>
  PHONE_REGEX.test(phone.replace(/[\s.-]/g, ''));

export interface ValidationErrors {
  [key: string]: string;
}

export const validateLoginForm = (email: string, password: string): ValidationErrors => {
  const errors: ValidationErrors = {};
  if (!email.trim()) {
    errors.email = 'Vui lòng nhập email';
  } else if (!isValidEmail(email)) {
    errors.email = 'Email không đúng định dạng';
  }
  if (!password.trim()) {
    errors.password = 'Vui lòng nhập mật khẩu';
  } else if (password.length < 4) {
    errors.password = 'Mật khẩu phải có ít nhất 4 ký tự';
  }
  return errors;
};

export const validateRegisterForm = (values: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  birthday: string;
}): ValidationErrors => {
  const errors: ValidationErrors = {};
  if (!values.name.trim()) {
    errors.name = 'Vui lòng nhập họ tên';
  }
  if (!values.email.trim()) {
    errors.email = 'Vui lòng nhập email';
  } else if (!isValidEmail(values.email)) {
    errors.email = 'Email không hợp lệ';
  }
  if (!values.password) {
    errors.password = 'Vui lòng nhập mật khẩu';
  } else if (values.password.length < 6) {
    errors.password = 'Mật khẩu tối thiểu 6 ký tự';
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Mật khẩu nhập lại không khớp';
  }
  if (!values.phone.trim()) {
    errors.phone = 'Vui lòng nhập số điện thoại';
  } else if (!isValidPhone(values.phone)) {
    errors.phone = 'Số điện thoại không hợp lệ';
  }
  if (!values.birthday) {
    errors.birthday = 'Vui lòng chọn ngày sinh';
  }
  return errors;
};

