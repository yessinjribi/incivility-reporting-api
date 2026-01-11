// Utility to categorize and deduplicate photos for reports
export function categorizeAndDedupPhotos(report = {}, confirmations = []) {
  const photosMap = new Map(); // key -> photo entry

  const addPhoto = (photo, kind, metadata = {}) => {
    const key = photo.url || photo.filename || photo.hash || JSON.stringify(photo);
    const existing = photosMap.get(key);
    const entry = {
      ...photo,
      type: kind,
      metadata: {
        // preserve any existing metadata but let caller pass overrides
        ...(existing && existing.metadata ? existing.metadata : {}),
        ...(metadata || {})
      }
    };
    // If an existing entry is present, we may want to upgrade its kind
    if (existing) {
      // Priority: resolution > validation > original
      const priority = { resolution: 3, validation: 2, report: 1, original: 1 };
      const existingPriority = priority[existing.type] || 0;
      const newPriority = priority[kind] || 0;
      if (newPriority >= existingPriority) {
        photosMap.set(key, entry);
      } else {
        // keep existing
      }
    } else {
      photosMap.set(key, entry);
    }
  };

  // Add original/report photos first
  (report.photos || []).filter(p => p).forEach(p => {
    const isResolution = p.type === 'resolution';
    const kind = isResolution ? 'resolution' : (p.type === 'validation' ? 'validation' : 'report');

    // If photo includes resolution-specific metadata (worker_name/comment), prefer it
    if (isResolution) {
      const author = p.worker_name || (p.resolution_submission && p.resolution_submission.worker_name) || 'Worker';
      const comment = p.comment || (p.resolution_submission && p.resolution_submission.comment) || '';
      const created_at = p.resolution_created_at || p.created_at || report.created_at;
      addPhoto(p, 'resolution', {
        author,
        comment,
        created_at,
        action_id: p.resolution_submission ? (p.resolution_submission.action_id || 'resolution') : 'resolution'
      });
    } else {
      addPhoto(p, kind, {
        author: report.reporter?.name || 'Anonymous',
        comment: report.description || '',
        created_at: p.created_at || report.created_at,
        action_id: 'original'
      });
    }
  });

  // Add confirmation proof photos - treat as validation and upgrade any existing originals
  (confirmations || []).forEach(conf => {
    const meta = {
      author: conf.validator_full_name || 'Anonymous',
      comment: conf.comment || conf.description || '',
      created_at: conf.created_at,
      action_id: conf.action_id
    };
    (conf.proof_photos || []).filter(pp => pp).forEach(pp => {
      addPhoto(pp, 'validation', meta);
    });
  });

  // Also include resolution_submissions (if present on report)
  (report.resolution_submissions || []).forEach(sub => {
    try {
      const meta = {
        author: sub.worker_name || sub.worker_id || 'Worker',
        comment: sub.comment || '',
        created_at: sub.created_at
      };
      (sub.photos || []).forEach(ph => {
        addPhoto(ph, 'resolution', meta);
      });
    } catch (e) {
      // ignore malformed entries
    }
  });

  // After processing, build categorized arrays
  const originals = [];
  const validations = [];
  const resolutions = [];

  photosMap.forEach((value) => {
    const t = value.type;
    if (t === 'resolution') resolutions.push(value);
    else if (t === 'validation') validations.push(value);
    else originals.push(value);
  });

  // Sort each category by created_at descending when available
  const sortByDateDesc = (arr) => arr.sort((a, b) => {
    const da = a.metadata && a.metadata.created_at ? new Date(a.metadata.created_at).getTime() : 0;
    const db = b.metadata && b.metadata.created_at ? new Date(b.metadata.created_at).getTime() : 0;
    return db - da;
  });

  sortByDateDesc(validations);
  sortByDateDesc(resolutions);
  sortByDateDesc(originals);

  return {
    originalPhotos: originals,
    validationPhotos: validations,
    resolutionPhotos: resolutions
  };
}
