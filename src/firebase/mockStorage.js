// Mock Firebase Storage — stores images as base64 in localStorage
export function getStorage() { return { _type: 'mockStorage' }; }

export function ref(storage, path) { return { _path: path }; }

export async function uploadBytes(storageRef, file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      localStorage.setItem('kts_file_' + storageRef._path, e.target.result);
      resolve({ ref: storageRef });
    };
    reader.readAsDataURL(file);
  });
}

export async function getDownloadURL(storageRef) {
  return localStorage.getItem('kts_file_' + storageRef._path) || '';
}
