/**
 * Photo Uploader Component
 * Handles image upload with preview, compression, and validation
 */

import { compressImage, validateImage, generatePreview, formatFileSize } from '../utils/imageCompression';
import { showToast } from '../utils/toast';
import i18next from 'i18next';

export class PhotoUploader {
  constructor(containerId, options = {}) {
    this.containerId = containerId;
    this.maxPhotos = options.maxPhotos || 10;
    this.photos = [];
    this.onChange = options.onChange || (() => {});
  }

  render() {
    const container = document.getElementById(this.containerId);
    if (!container) return;

    container.innerHTML = `
      <div class="photo-uploader">
        <!-- Drop Zone -->
        <div id="dropZone" class="border-2 border-dashed border-neutral-gray-300 rounded-lg p-8 text-center hover:border-primary-blue transition-colors cursor-pointer">
          <div class="text-5xl mb-4">📷</div>
          <p class="text-neutral-gray-700 mb-2">${i18next.t('reports.create.dragDropPhotos')}</p>
          <p class="text-sm text-neutral-gray-500 mb-4">${i18next.t('reports.create.or')}</p>
          <div class="flex justify-center">
            <button type="button" class="btn-primary" id="selectPhotosBtn">
              ${i18next.t('reports.create.selectPhotos')}
            </button>
          </div>
          <input type="file" id="photoInput" accept="image/jpeg,image/jpg,image/png,image/webp" multiple class="hidden">
          <p class="text-xs text-neutral-gray-500 mt-4">
            ${i18next.t('reports.create.photoLimits', { max: this.maxPhotos })}
          </p>
        </div>

        <!-- Preview Grid -->
        <div id="photoPreview" class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mt-6"></div>
      </div>
    `;

    this.attachEventListeners();
  }

  attachEventListeners() {
    const dropZone = document.getElementById('dropZone');
    const photoInput = document.getElementById('photoInput');
    const selectBtn = document.getElementById('selectPhotosBtn');

    // Click to select
    selectBtn?.addEventListener('click', () => photoInput?.click());
    dropZone?.addEventListener('click', (e) => {
      if (e.target.id !== 'selectPhotosBtn') {
        photoInput?.click();
      }
    });

    // File input change
    photoInput?.addEventListener('change', (e) => {
      this.handleFiles(e.target.files);
    });

    // Drag and drop
    dropZone?.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('border-primary-blue', 'bg-blue-50');
    });

    dropZone?.addEventListener('dragleave', (e) => {
      e.preventDefault();
      dropZone.classList.remove('border-primary-blue', 'bg-blue-50');
    });

    dropZone?.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('border-primary-blue', 'bg-blue-50');
      this.handleFiles(e.dataTransfer.files);
    });
  }

  async handleFiles(fileList) {
    const files = Array.from(fileList);

    if (this.photos.length + files.length > this.maxPhotos) {
      showToast(i18next.t('reports.create.errors.tooManyPhotos', { max: this.maxPhotos }), 'error');
      return;
    }

    for (const file of files) {
      // Validate
      const validation = validateImage(file);
      if (!validation.valid) {
        showToast(validation.error, 'error');
        continue;
      }

      try {
        // Compress
        const result = await compressImage(file);
        
        // Add to photos array
        const photo = {
          id: Date.now() + Math.random(),
          file: result.file,
          preview: generatePreview(result.file),
          originalSize: result.originalSize,
          compressedSize: result.compressedSize,
          compressionRatio: result.compressionRatio
        };

        this.photos.push(photo);
      } catch (error) {
        showToast(error.message, 'error');
      }
    }

    this.renderPreviews();
    this.onChange(this.photos);
  }

  renderPreviews() {
    const previewContainer = document.getElementById('photoPreview');
    if (!previewContainer) return;

    previewContainer.innerHTML = this.photos.map((photo, index) => `
      <div class="relative group">
        <img 
          src="${photo.preview}" 
          alt="Photo ${index + 1}"
          class="w-full h-32 object-cover rounded-lg shadow-sm"
        >
        <button
          type="button"
          class="absolute top-2 right-2 bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
          data-photo-id="${photo.id}"
          onclick="window.photoUploader.removePhoto('${photo.id}')"
        >
          ✕
        </button>
        <div class="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-xs p-1 rounded-b-lg opacity-0 group-hover:opacity-100 transition-opacity">
          ${formatFileSize(photo.compressedSize)} (${photo.compressionRatio}% compressed)
        </div>
      </div>
    `).join('');
  }

  removePhoto(photoId) {
    this.photos = this.photos.filter(p => p.id !== photoId);
    this.renderPreviews();
    this.onChange(this.photos);
  }

  getPhotos() {
    return this.photos.map(p => p.file);
  }

  reset() {
    this.photos = [];
    this.renderPreviews();
    const photoInput = document.getElementById('photoInput');
    if (photoInput) photoInput.value = '';
  }
}

export default PhotoUploader;
