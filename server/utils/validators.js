export const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

export const validatePassword = (password) => {
  return password.length >= 8;
};

export const validateVideoInput = (data) => {
  const { title, description, tags } = data;
  if (!title || title.length < 5) return false;
  if (description && description.length > 5000) return false;
  if (tags && tags.length > 10) return false;
  return true;
};