const firebaseConfig = {
    apiKey: "AIzaSyDvhOWfhg98Lh0HjBmMr-GGMtNt7M3l2iI",
    authDomain: "sports-5192b.firebaseapp.com",
    databaseURL: "https://sports-5192b-default-rtdb.firebaseio.com",
    projectId: "sports-5192b",
    storageBucket: "sports-5192b.firebasestorage.app",
    messagingSenderId: "834964443975",
    appId: "1:834964443975:web:877b1b64943e5bd7797262",
    measurementId: "G-DDFZXL4J9V"
};

firebase.initializeApp(firebaseConfig);
const database = firebase.database();

let playersData = []; 
let selectedGender = '';
let selectedRole = '';
let editMode = false;

// Determine sport based on page
const selectedSport = document.title.includes('Cricket') ? 'CRICKET' : 'FOOTBALL';

// Create reference based on sport - storing separately
const playersRef = selectedSport === 'CRICKET' 
    ? database.ref('cricket') 
    : database.ref('football');

// Get user role from session
const userRole = sessionStorage.getItem('userRole');

// Listen for changes in the sport-specific database
playersRef.on('value', (snapshot) => {
    const data = snapshot.val();
    if (data) {
        playersData = Object.keys(data).map(key => ({
            id: key, 
            ...data[key]
        }));
    } else {
        playersData = [];
    }
    
    if (selectedGender) {
        showPlayers();
    }
});

const roleOptions = {
    'CRICKET': {
        'roles': ['BATTER', 'BOWLER', 'WICKETKEEPER', 'ALLROUNDER'],
        'styles': {
            'BATTER': ['Right Hand Batsmen', 'Left Hand Batsmen'],
            'BOWLER': ['Right Arm Spin', 'Left Arm Spin', 'Right Arm Fast', 'Left Arm Fast'],
            'WICKETKEEPER': ['Right Hand Keeper', 'Left Hand Keeper'],
            'ALLROUNDER': ['Batting Allrounder', 'Bowling Allrounder']
        }
    },
    'FOOTBALL': {
        'roles': ['GOALKEEPER', 'DEFENDER', 'MIDFIELDER', 'FORWARD'],
        'styles': {
            'GOALKEEPER': ['Left', 'Right'],
            'DEFENDER': ['Left Foot', 'Right Foot', 'Both Foot'],
            'MIDFIELDER': ['Left Foot', 'Right Foot', 'Both Foot'],
            'FORWARD': ['Left Foot', 'Right Foot', 'Both Foot']
        }
    }
};

function updateRoleOptions() {
    const sportSelect = document.getElementById('playerSport');
    const roleSelect = document.getElementById('playerRole');
    const styleSelect = document.getElementById('playerStyle');
    
    roleSelect.innerHTML = '<option value="">Select Role</option>';
    styleSelect.innerHTML = '<option value="">Select Role First</option>';
    styleSelect.disabled = true;

    const sport = sportSelect.value;
    if (sport && roleOptions[sport]) {
        roleSelect.disabled = false;
        roleOptions[sport].roles.forEach(role => {
            const option = document.createElement('option');
            option.value = role;
            option.textContent = role;
            roleSelect.appendChild(option);
        });
    } else {
        roleSelect.disabled = true;
    }
}

function updateStyleOptions() {
    const sportSelect = document.getElementById('playerSport');
    const roleSelect = document.getElementById('playerRole');
    const styleSelect = document.getElementById('playerStyle');
    styleSelect.innerHTML = '<option value="">Select Style</option>';
    
    const sport = sportSelect.value;
    const role = roleSelect.value;
    
    if (sport && role && roleOptions[sport] && roleOptions[sport].styles[role]) {
        styleSelect.disabled = false;
        roleOptions[sport].styles[role].forEach(style => {
            const option = document.createElement('option');
            option.value = style;
            option.textContent = style;
            styleSelect.appendChild(option);
        });
    } else {
        styleSelect.disabled = true;
        styleSelect.innerHTML = '<option value="">Select Role First</option>';
    }
}

function calculateAge(dob) {
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const month = today.getMonth() - birth.getMonth();
    if (month < 0 || (month === 0 && today.getDate() < birth.getDate())) age--;
    return age;
}

function selectGender(gender) {
    selectedGender = gender;
    document.getElementById('genderSection').style.display = 'none';
    document.getElementById('roleAndTableSection').style.display = 'block';
    showPlayers();
}

function backToGenderSelection() {
    document.getElementById('roleAndTableSection').style.display = 'none';
    document.getElementById('genderSection').style.display = 'block';
    selectedGender = '';
    selectedRole = '';
}

function selectRole(role) {
    selectedRole = role;
    showPlayers();
}

function showAllPlayers() {
    selectedRole = 'ALL';
    showPlayers();
}

function showPlayers() {
    const tableBody = document.getElementById('playersTableBody');
    const noPlayers = document.getElementById('noPlayersMessage');
    const tableWrapper = document.getElementById('tableWrapper');
    const tableTitle = document.getElementById('tableTitle');

    // Filter by gender only (sport is already filtered by database reference)
    let filtered = playersData.filter(p => p.gender === selectedGender);

    if (selectedRole && selectedRole !== 'ALL') {
        filtered = filtered.filter(p => p.role === selectedRole);
    }

    const genderText = selectedGender === 'MALE' ? 'MENS' : 'WOMENS';
    tableTitle.textContent = `${selectedSport} - ${genderText} - ${selectedRole || 'ALL PLAYERS'}`;

    tableBody.innerHTML = '';
    if (filtered.length === 0) {
        noPlayers.style.display = 'block';
        tableWrapper.style.display = 'none';
    } else {
        noPlayers.style.display = 'none';
        tableWrapper.style.display = 'block';
        filtered.forEach(player => {
            // Show edit button only for admins
            const actionColumn = userRole === 'admin' 
                ? `<td><button class="btn btn-sm btn-primary" onclick="editPlayer('${player.id}')">Edit</button></td>`
                : '';
            
            tableBody.innerHTML += `
                <tr>
                    <td>${player.id}</td>
                    <td>${player.name}</td>
                    <td>${player.dob}</td>
                    <td>${player.age}</td>
                    <td>${player.gender}</td>
                    <td>${player.role}</td>
                    <td>${player.style}</td>
                    ${actionColumn}
                </tr>
            `;
        });
    }
}

function validateForm() {
    const form = document.getElementById('playerForm');
    const inputs = form.querySelectorAll('input[required], select[required]');
    let isValid = true;
    
    inputs.forEach(input => {
        if (input.type === 'radio') {
            const radioGroup = form.querySelector(`input[name="${input.name}"]:checked`);
            if (!radioGroup) {
                isValid = false;
            }
        } else {
            if (!input.value) {
                isValid = false;
                input.classList.add('is-invalid');
            } else if (input.id === 'playerName' && !/^[A-Za-z ]+$/.test(input.value)) {
                isValid = false;
                input.classList.add('is-invalid');
            } else {
                input.classList.remove('is-invalid');
            }
        }
    });
    
    return isValid;
}

function savePlayer() {
    // Check if user is admin
    if (userRole !== 'admin') {
        alert('Only administrators can create or edit players.');
        return;
    }

    if (!validateForm()) {
        console.error('Validation failed: Please fill all required fields correctly.');
        return;
    }

    const id = document.getElementById('playerId').value;
    const name = document.getElementById('playerName').value.trim();
    const dob = document.getElementById('playerDOB').value;
    const role = document.getElementById('playerRole').value;
    const style = document.getElementById('playerStyle').value;
    const gender = document.querySelector('input[name="gender"]:checked').value;
    const age = calculateAge(dob);
    const sport = document.getElementById('playerSport').value;

    // Store without sport field since it's in the path
    const playerData = { name, dob, age, gender, role, style };

    if (editMode) {
        // Update in sport-specific path
        playersRef.child(id).update(playerData)
            .then(() => {
                console.log('Player updated successfully!');
                editMode = false;
            })
            .catch((error) => console.error("Error updating player: ", error));
    } else {
        // Generate next ID
        let nextId = 1;
        if (playersData && playersData.length > 0) {
            const maxId = playersData.reduce((max, p) => {
                const currentId = parseInt(p.id, 10);
                return currentId > max ? currentId : max;
            }, 0);
            nextId = maxId + 1;
        }
        
        const newPlayerId = String(nextId).padStart(2, '0');
        
        // Save to sport-specific path
        playersRef.child(newPlayerId).set(playerData)
            .then(() => console.log('Player created successfully with ID:', newPlayerId))
            .catch((error) => console.error("Error creating player: ", error));
    }

    const modalElement = document.getElementById('createPlayerModal');
    const modalInstance = bootstrap.Modal.getInstance(modalElement);
    if (modalInstance) {
        modalInstance.hide();
    }
    
    document.getElementById('playerForm').reset();
    document.getElementById('modalTitle').textContent = 'Create New Player';
    document.getElementById('submitBtn').textContent = 'Submit';
    document.getElementById('playerStyle').disabled = true;
}

function editPlayer(id) {
    // Check if user is admin
    if (userRole !== 'admin') {
        alert('Only administrators can edit players.');
        return;
    }

    const player = playersData.find(p => p.id === id);
    if (!player) return;

    editMode = true;
    document.getElementById('modalTitle').textContent = 'Edit Player';
    document.getElementById('submitBtn').textContent = 'Update';
    document.getElementById('playerId').value = player.id;
    document.getElementById('playerName').value = player.name;
    document.getElementById('playerDOB').value = player.dob;
    
    const sportSelect = document.getElementById('playerSport');
    if (sportSelect.tagName === 'SELECT') {
         sportSelect.value = selectedSport;
    }
   
    updateRoleOptions();
    document.getElementById('playerRole').value = player.role;
    updateStyleOptions();
    document.getElementById('playerStyle').value = player.style;
    document.querySelector(`input[name="gender"][value="${player.gender}"]`).checked = true;

    new bootstrap.Modal(document.getElementById('createPlayerModal')).show();
}