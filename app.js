// Default password for parent mode
const DEFAULT_PASSWORD = 'parent123';

// YouTube Player instance
let player = null;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    // Initialize storage if not exists
    if (!localStorage.getItem('parentPassword')) {
        localStorage.setItem('parentPassword', DEFAULT_PASSWORD);
    }
    if (!localStorage.getItem('approvedVideos')) {
        localStorage.setItem('approvedVideos', JSON.stringify([]));
    }
});

// Mode Selection
function enterKidMode() {
    hideAllScreens();
    document.getElementById('kid-mode').style.display = 'block';
    loadKidVideos();
}

function showParentLogin() {
    hideAllScreens();
    document.getElementById('parent-login').style.display = 'block';
    document.getElementById('parent-password').value = '';
}

function backToModeSelection() {
    hideAllScreens();
    document.getElementById('mode-selection').style.display = 'block';
}

function hideAllScreens() {
    const screens = document.querySelectorAll('.screen');
    screens.forEach(screen => screen.style.display = 'none');
}

// Parent Login
function checkParentPassword() {
    const password = document.getElementById('parent-password').value;
    const savedPassword = localStorage.getItem('parentPassword');

    if (password === savedPassword) {
        hideAllScreens();
        document.getElementById('parent-mode').style.display = 'block';
        loadApprovedVideos();
    } else {
        alert('❌ Wrong password! Try again.');
    }
}

// Extract YouTube Video ID from URL
function getYouTubeVideoId(url) {
    const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[7].length === 11) ? match[7] : null;
}

// Add Video (Parent Mode)
async function addVideo() {
    const url = document.getElementById('youtube-url').value;
    const statusDiv = document.getElementById('add-video-status');

    if (!url) {
        showStatus(statusDiv, 'Please enter a YouTube URL', 'error');
        return;
    }

    const videoId = getYouTubeVideoId(url);
    if (!videoId) {
        showStatus(statusDiv, 'Invalid YouTube URL', 'error');
        return;
    }

    // Get video info using YouTube oEmbed API
    try {
        const response = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
        const data = await response.json();

        const video = {
            id: videoId,
            title: data.title,
            thumbnail: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
            addedDate: new Date().toISOString()
        };

        // Add to approved videos
        const approvedVideos = JSON.parse(localStorage.getItem('approvedVideos'));

        // Check if video already exists
        if (approvedVideos.some(v => v.id === videoId)) {
            showStatus(statusDiv, 'This video is already approved!', 'error');
            return;
        }

        approvedVideos.push(video);
        localStorage.setItem('approvedVideos', JSON.stringify(approvedVideos));

        showStatus(statusDiv, '✅ Video added successfully!', 'success');
        document.getElementById('youtube-url').value = '';
        loadApprovedVideos();

    } catch (error) {
        showStatus(statusDiv, 'Error adding video. Please check the URL.', 'error');
    }
}

// Remove Video
function removeVideo(videoId) {
    if (confirm('Are you sure you want to remove this video?')) {
        let approvedVideos = JSON.parse(localStorage.getItem('approvedVideos'));
        approvedVideos = approvedVideos.filter(v => v.id !== videoId);
        localStorage.setItem('approvedVideos', JSON.stringify(approvedVideos));
        loadApprovedVideos();
    }
}

// Load Approved Videos (Parent Mode)
function loadApprovedVideos() {
    const approvedVideos = JSON.parse(localStorage.getItem('approvedVideos'));
    const listDiv = document.getElementById('approved-videos-list');

    if (approvedVideos.length === 0) {
        listDiv.innerHTML = '<p style="color: #999;">No videos added yet.</p>';
        return;
    }

    listDiv.innerHTML = approvedVideos.map(video => `
        <div class="approved-item">
            <img src="${video.thumbnail}" alt="${video.title}">
            <div class="approved-item-info">
                <h4>${video.title}</h4>
                <small>Added: ${new Date(video.addedDate).toLocaleDateString()}</small>
            </div>
            <button class="remove-button" onclick="removeVideo('${video.id}')">Remove</button>
        </div>
    `).join('');
}

// Load Videos for Kid Mode
function loadKidVideos() {
    const approvedVideos = JSON.parse(localStorage.getItem('approvedVideos'));
    const gridDiv = document.getElementById('video-grid');
    const noVideosDiv = document.getElementById('no-videos-message');

    if (approvedVideos.length === 0) {
        gridDiv.style.display = 'none';
        noVideosDiv.style.display = 'block';
        return;
    }

    gridDiv.style.display = 'grid';
    noVideosDiv.style.display = 'none';

    gridDiv.innerHTML = approvedVideos.map(video => `
        <div class="video-card" onclick="playVideo('${video.id}', '${escapeHtml(video.title)}')">
            <img src="${video.thumbnail}" alt="${video.title}" class="video-thumbnail">
            <div class="video-info">
                <h3>${video.title}</h3>
            </div>
        </div>
    `).join('');
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Play Video
function playVideo(videoId, title) {
    const modal = document.getElementById('video-player-modal');
    const titleElement = document.getElementById('video-title');

    // Unescape the title
    const textarea = document.createElement('textarea');
    textarea.innerHTML = title;
    titleElement.textContent = textarea.value;

    modal.style.display = 'block';

    // Create YouTube player
    if (player) {
        player.loadVideoById(videoId);
    } else {
        player = new YT.Player('youtube-player', {
            height: '500',
            width: '100%',
            videoId: videoId,
            playerVars: {
                'playsinline': 1,
                'rel': 0,
                'modestbranding': 1
            }
        });
    }
}

// Close Video Player
function closeVideoPlayer() {
    const modal = document.getElementById('video-player-modal');
    modal.style.display = 'none';
    if (player) {
        player.stopVideo();
    }
}

// Change Password
function changePassword() {
    const newPassword = document.getElementById('new-password').value;
    const statusDiv = document.getElementById('settings-status');

    if (!newPassword || newPassword.length < 4) {
        showStatus(statusDiv, 'Password must be at least 4 characters', 'error');
        return;
    }

    localStorage.setItem('parentPassword', newPassword);
    showStatus(statusDiv, '✅ Password updated successfully!', 'success');
    document.getElementById('new-password').value = '';
}

// Show Status Message
function showStatus(element, message, type) {
    element.textContent = message;
    element.className = type;
    element.style.display = 'block';

    setTimeout(() => {
        element.style.display = 'none';
    }, 3000);
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('video-player-modal');
    if (event.target === modal) {
        closeVideoPlayer();
    }
}

// Handle Enter key for password inputs
document.addEventListener('keypress', function(event) {
    if (event.key === 'Enter') {
        const parentPassword = document.getElementById('parent-password');
        const newPassword = document.getElementById('new-password');

        if (document.activeElement === parentPassword) {
            checkParentPassword();
        } else if (document.activeElement === newPassword) {
            changePassword();
        }
    }
});
