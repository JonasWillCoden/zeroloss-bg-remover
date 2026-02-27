import { removeBackground } from '@imgly/background-removal';

document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    
    // UI States
    const dropContent = document.getElementById('drop-content');
    const processingState = document.getElementById('processing-state');
    const resultState = document.getElementById('result-state');
    
    // Processing UI Elements
    const statusText = document.getElementById('status-text');
    const subStatusText = document.getElementById('sub-status-text');
    const progressContainer = document.getElementById('progress-container');
    const progressBar = document.getElementById('progressBar');
    
    // Result UI Elements
    const resultImage = document.getElementById('result-image');
    const downloadBtn = document.getElementById('download-btn');
    const resetBtn = document.getElementById('reset-btn');

    let currentFile = null;
    let processedBlobUrl = null;

    // --- Drag and Drop Handling ---
    
    // Prevent default drag behaviors
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults (e) {
        e.preventDefault();
        e.stopPropagation();
    }

    // Highlight drop zone
    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => {
            dropZone.classList.add('dragover');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => {
            dropZone.classList.remove('dragover');
        }, false);
    });

    // Handle dropped files
    dropZone.addEventListener('drop', handleDrop, false);
    
    // Click to upload
    dropZone.addEventListener('click', (e) => {
        // Prevent click if we are processing or in result state, unless clicking specifically on drop zone when empty
        if (dropContent.style.display !== 'none') {
            fileInput.click();
        }
    });

    fileInput.addEventListener('change', function(e) {
        if (this.files && this.files.length > 0) {
            handleFile(this.files[0]);
        }
    });

    function handleDrop(e) {
        if (dropContent.style.display === 'none') return; // Don't handle drops if not in initial state
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files && files.length > 0) {
            handleFile(files[0]);
        }
    }

    // --- Image Processing Logic ---

    async function handleFile(file) {
        // Validate
        if (!file.type.match('image.*')) {
            alert('Please select a valid image file (JPG, PNG, WEBP).');
            return;
        }

        currentFile = file;
        
        // Switch UI to processing
        switchToState('processing');
        statusText.innerText = "Initializing AI model...";
        subStatusText.innerText = "Running fully offline. Please wait.";
        
        try {
            // Configuration for maximum quality
            const config = {
                progress: (key, current, total) => {
                    if (key.includes('fetch')) {
                        statusText.innerText = "Downloading AI models...";
                        subStatusText.innerText = "This happens only once.";
                        if (total > 0) {
                            progressContainer.style.display = 'block';
                            const p = document.getElementById('progress-bar');
                            if(p) p.style.width = `${Math.round((current/total) * 100)}%`;
                        }
                    } else if (key.includes('compute')) {
                        progressContainer.style.display = 'none';
                        statusText.innerText = "Removing Background...";
                        subStatusText.innerText = "Extracting high-res alpha mask...";
                    }
                }
            };

            console.log("Starting background removal for", file.name);
            const blob = await removeBackground(file, config);
            
            console.log("Background removal complete");
            
            // Create object URL
            if (processedBlobUrl) URL.revokeObjectURL(processedBlobUrl);
            processedBlobUrl = URL.createObjectURL(blob);
            
            // Show result
            resultImage.src = processedBlobUrl;
            switchToState('result');
            
        } catch (error) {
            console.error("Error removing background:", error);
            alert("Error processing image: " + error.message);
            switchToState('initial');
        }
    }

    // --- Actions ---

    downloadBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!processedBlobUrl) return;
        
        const a = document.createElement('a');
        a.href = processedBlobUrl;
        
        // Keep original name but add _nobg.png
        const originalName = currentFile ? currentFile.name : "image.png";
        const nameWithoutExt = originalName.substring(0, originalName.lastIndexOf('.')) || originalName;
        a.download = `${nameWithoutExt}_nobg.png`;
        
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    });

    resetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        fileInput.value = '';
        currentFile = null;
        if (processedBlobUrl) {
            URL.revokeObjectURL(processedBlobUrl);
            processedBlobUrl = null;
            resultImage.src = '';
        }
        switchToState('initial');
    });

    // --- UI State Manager ---

    function switchToState(state) {
        dropContent.style.display = 'none';
        processingState.style.display = 'none';
        resultState.style.display = 'none';
        progressContainer.style.display = 'none';
        
        // reset drop zone cursor
        dropZone.style.cursor = 'default';

        if (state === 'initial') {
            dropContent.style.display = 'flex';
            dropContent.classList.add('fade-in');
            dropZone.style.cursor = 'pointer';
        } else if (state === 'processing') {
            processingState.style.display = 'flex';
            processingState.classList.add('fade-in');
        } else if (state === 'result') {
            resultState.style.display = 'flex';
            resultState.classList.add('fade-in');
        }
    }
});
