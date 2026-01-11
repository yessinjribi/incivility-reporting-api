/**
 * Image Compression Utility
 * Compresses images client-side before upload to reduce bandwidth and storage
 */

import { t } from 'i18next';

export const compressImage = async (file, options = {}) => {
  const {
    maxWidth = 1920,
    maxHeight = 1080,
    quality = 0.8,
    maxSizeMB = 5
  } = options;

  return new Promise((resolve, reject) => {
    // Check file size
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > maxSizeMB) {
      reject(new Error(`Image size (${fileSizeMB.toFixed(2)}MB) exceeds maximum allowed size (${maxSizeMB}MB)`));
      return;
    }

    const reader = new FileReader();
    
    reader.onload = (e) => {
      const img = new Image();
      
      img.onload = () => {
        // Calculate new dimensions
        let { width, height } = img;
        
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        if (height > maxHeight) {
          width = (width * maxHeight) / height;
          height = maxHeight;
        }
        
        // Create canvas and compress
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        // Convert to blob
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error(t('common.errors.imageCompressionFailed')));
              return;
            }
            
            // Create new file from blob
            const compressedFile = new File(
              [blob],
              file.name,
              { type: 'image/jpeg', lastModified: Date.now() }
            );
            
            resolve({
              file: compressedFile,
              originalSize: file.size,
              compressedSize: blob.size,
              compressionRatio: ((1 - blob.size / file.size) * 100).toFixed(1)
            });
          },
          'image/jpeg',
          quality
        );
      };
      
      img.onerror = () => reject(new Error(t('common.errors.imageLoadFailed')));
      img.src = e.target.result;
    };
    
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};

/**
 * Validate image file
 */
export const validateImage = (file) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  const maxSizeMB = 5;
  const fileSizeMB = file.size / (1024 * 1024);
  
  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: t('common.errors.fileTypeNotAllowed')
    };
  }
  
  if (fileSizeMB > maxSizeMB) {
    return {
      valid: false,
      error: t('common.errors.fileSizeExceeded', { size: fileSizeMB.toFixed(2), limit: maxSizeMB })
    };
  }
  
  return { valid: true };
};

/**
 * Generate preview URL for image
 */
export const generatePreview = (file) => {
  return URL.createObjectURL(file);
};

/**
 * Format file size
 */
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};
