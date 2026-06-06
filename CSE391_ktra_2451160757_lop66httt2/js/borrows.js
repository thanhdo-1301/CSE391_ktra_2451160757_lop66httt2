// Store editing ID
let editingBorrowId = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    loadBorrows();
    setTodayAsMaxDate();
});

// Set today as max date for borrow date input
function setTodayAsMaxDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('borrowDate').max = today;
}

// Load borrows from Local Storage and display
function loadBorrows() {
    const borrows = getBorrowsFromStorage();
    displayBorrows(borrows);
    updateStatistics(borrows);
}

// Get borrows from Local Storage
function getBorrowsFromStorage() {
    const stored = localStorage.getItem('borrows');
    return stored ? JSON.parse(stored) : [];
}

// Save borrows to Local Storage
function saveBorrowsToStorage(borrows) {
    localStorage.setItem('borrows', JSON.stringify(borrows));
}

// Display borrows in table
function displayBorrows(borrows) {
    const tbody = document.getElementById('borrowTableBody');

    if (borrows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="no-data">Không có dữ liệu</td></tr>';
        return;
    }

    tbody.innerHTML = borrows.map(borrow => `
        <tr>
            <td>${escapeHtml(borrow.borrowId)}</td>
            <td>${escapeHtml(borrow.borrowerName)}</td>
            <td>${escapeHtml(borrow.bookId)}</td>
            <td>${formatDate(borrow.borrowDate)}</td>
            <td>${formatDate(borrow.returnDate)}</td>
            <td>${escapeHtml(borrow.phone)}</td>
            <td>
                <span class="status-badge ${borrow.status === 'Đang mượn' ? 'status-borrowed' : 'status-returned'}">
                    ${escapeHtml(borrow.status)}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-edit" onclick="editBorrow('${escapeHtml(borrow.borrowId)}')">Sửa</button>
                    <button class="btn btn-delete" onclick="confirmDelete('${escapeHtml(borrow.borrowId)}')">Xóa</button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Update statistics
function updateStatistics(borrows) {
    const total = borrows.length;
    const active = borrows.filter(b => b.status === 'Đang mượn').length;
    const returned = borrows.filter(b => b.status === 'Đã trả').length;

    document.getElementById('totalBorrows').textContent = total;
    document.getElementById('activeBorrows').textContent = active;
    document.getElementById('returnedBorrows').textContent = returned;
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
}

// Escape HTML
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// Open modal for adding new borrow
function openAddModal() {
    editingBorrowId = null;
    document.getElementById('modalTitle').textContent = 'Thêm Phiếu Mượn Mới';
    resetForm();
    document.getElementById('borrowModal').style.display = 'block';
}

// Close modal
function closeModal() {
    document.getElementById('borrowModal').style.display = 'none';
    resetForm();
    editingBorrowId = null;
}

// Edit borrow
function editBorrow(borrowId) {
    const borrows = getBorrowsFromStorage();
    const borrow = borrows.find(b => b.borrowId === borrowId);

    if (borrow) {
        editingBorrowId = borrowId;
        document.getElementById('modalTitle').textContent = 'Chỉnh Sửa Phiếu Mượn';
        
        document.getElementById('borrowId').value = borrow.borrowId;
        document.getElementById('borrowId').disabled = true;
        document.getElementById('borrowerName').value = borrow.borrowerName;
        document.getElementById('bookId').value = borrow.bookId;
        document.getElementById('category').value = borrow.category;
        document.getElementById('borrowDate').value = borrow.borrowDate;
        document.getElementById('returnDate').value = borrow.returnDate;
        document.getElementById('phone').value = borrow.phone;
        document.getElementById('email').value = borrow.email;
        document.getElementById('status').value = borrow.status;
        document.getElementById('notes').value = borrow.notes;

        document.getElementById('borrowModal').style.display = 'block';
    }
}

// Confirm delete
function confirmDelete(borrowId) {
    if (confirm('Bạn có chắc chắn muốn xóa phiếu mượn này?')) {
        deleteBorrow(borrowId);
    }
}

// Delete borrow
function deleteBorrow(borrowId) {
    let borrows = getBorrowsFromStorage();
    borrows = borrows.filter(b => b.borrowId !== borrowId);
    saveBorrowsToStorage(borrows);
    loadBorrows();
}

// Reset form
function resetForm() {
    document.getElementById('borrowForm').reset();
    document.getElementById('borrowId').disabled = false;
    clearAllErrors();
}

// Clear all errors
function clearAllErrors() {
    const errorMessages = document.querySelectorAll('.error-message');
    errorMessages.forEach(msg => {
        msg.classList.remove('show');
        msg.textContent = '';
    });

    const inputs = document.querySelectorAll('input, select, textarea');
    inputs.forEach(input => input.classList.remove('error'));
}

// Handle form submit
function handleFormSubmit(event) {
    event.preventDefault();
    clearAllErrors();

    // Get form values
    const formData = {
        borrowId: document.getElementById('borrowId').value.trim(),
        borrowerName: document.getElementById('borrowerName').value.trim(),
        bookId: document.getElementById('bookId').value.trim(),
        category: document.getElementById('category').value,
        borrowDate: document.getElementById('borrowDate').value,
        returnDate: document.getElementById('returnDate').value,
        phone: document.getElementById('phone').value.trim(),
        email: document.getElementById('email').value.trim(),
        status: document.getElementById('status').value,
        notes: document.getElementById('notes').value.trim()
    };

    // Validate
    if (!validateForm(formData)) {
        return;
    }

    // Save to storage
    let borrows = getBorrowsFromStorage();

    if (editingBorrowId) {
        // Update existing
        const index = borrows.findIndex(b => b.borrowId === editingBorrowId);
        if (index !== -1) {
            borrows[index] = formData;
        }
    } else {
        // Add new
        borrows.push(formData);
    }

    saveBorrowsToStorage(borrows);
    loadBorrows();
    closeModal();
}

// Validate form
function validateForm(data) {
    let isValid = true;

    // Validate Borrow ID
    if (!data.borrowId) {
        showError('borrowId', 'Mã phiếu mượn không được để trống');
        isValid = false;
    } else if (!/^PM-\d{4}$/.test(data.borrowId)) {
        showError('borrowId', 'Mã phiếu phải theo định dạng PM-XXXX (VD: PM-2048)');
        isValid = false;
    } else if (!editingBorrowId) {
        // Check duplicate only when adding new
        const borrows = getBorrowsFromStorage();
        if (borrows.some(b => b.borrowId === data.borrowId)) {
            showError('borrowId', 'Mã phiếu mượn đã tồn tại');
            isValid = false;
        }
    }

    // Validate Borrower Name
    if (!data.borrowerName) {
        showError('borrowerName', 'Họ tên người mượn không được để trống');
        isValid = false;
    } else if (data.borrowerName.length < 2 || data.borrowerName.length > 40) {
        showError('borrowerName', 'Họ tên phải từ 2 đến 40 ký tự');
        isValid = false;
    } else if (!/^[a-zA-Z\s]+$/.test(data.borrowerName)) {
        showError('borrowerName', 'Họ tên chỉ chứa chữ cái và khoảng trắng');
        isValid = false;
    }

    // Validate Book ID
    if (!data.bookId) {
        showError('bookId', 'Mã sách không được để trống');
        isValid = false;
    } else if (!/^BK\d{5}$/.test(data.bookId)) {
        showError('bookId', 'Mã sách phải có định dạng BK00000 (VD: BK10234)');
        isValid = false;
    }

    // Validate Category
    if (!data.category) {
        showError('category', 'Thể loại sách không được để trống');
        isValid = false;
    }

    // Validate Borrow Date
    if (!data.borrowDate) {
        showError('borrowDate', 'Ngày mượn không được để trống');
        isValid = false;
    } else {
        const borrowDate = new Date(data.borrowDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (borrowDate > today) {
            showError('borrowDate', 'Ngày mượn không được lớn hơn ngày hôm nay');
            isValid = false;
        }
    }

    // Validate Return Date
    if (!data.returnDate) {
        showError('returnDate', 'Hạn trả không được để trống');
        isValid = false;
    } else {
        const borrowDate = new Date(data.borrowDate);
        const returnDate = new Date(data.returnDate);
        if (returnDate < borrowDate) {
            showError('returnDate', 'Hạn trả phải lớn hơn hoặc bằng ngày mượn');
            isValid = false;
        } else {
            const diffTime = returnDate - borrowDate;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            if (diffDays > 30) {
                showError('returnDate', 'Hạn trả không được vượt quá 30 ngày từ ngày mượn');
                isValid = false;
            }
        }
    }

    // Validate Phone
    if (!data.phone) {
        showError('phone', 'Số điện thoại không được để trống');
        isValid = false;
    } else if (!/^\d{10}$/.test(data.phone)) {
        showError('phone', 'Số điện thoại phải gồm đúng 10 chữ số');
        isValid = false;
    } else if (!/^(03|05|07|08|09)\d{8}$/.test(data.phone)) {
        showError('phone', 'Số điện thoại phải bắt đầu bằng 03, 05, 07, 08 hoặc 09');
        isValid = false;
    }

    // Validate Email
    if (!data.email) {
        showError('email', 'Email không được để trống');
        isValid = false;
    } else if (!isValidEmail(data.email)) {
        showError('email', 'Email không hợp lệ');
        isValid = false;
    } else if (!data.email.endsWith('@library.vn')) {
        showError('email', 'Email phải kết thúc bằng @library.vn');
        isValid = false;
    }

    // Validate Status
    if (!data.status) {
        showError('status', 'Trạng thái mượn không được để trống');
        isValid = false;
    }

    // Validate Notes
    if (data.notes && data.notes.length > 120) {
        showError('notes', 'Ghi chú không được vượt quá 120 ký tự');
        isValid = false;
    }
    if (data.notes && /<[^>]*>/g.test(data.notes)) {
        showError('notes', 'Ghi chú không được chứa thẻ HTML');
        isValid = false;
    }

    return isValid;
}

// Validate email format
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Show error message
function showError(fieldName, message) {
    const errorElement = document.getElementById(fieldName + 'Error');
    const inputElement = document.getElementById(fieldName);

    if (errorElement) {
        errorElement.textContent = message;
        errorElement.classList.add('show');
    }

    if (inputElement) {
        inputElement.classList.add('error');
    }
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('borrowModal');
    if (event.target === modal) {
        closeModal();
    }
};

// Remove error styling when user starts typing
document.addEventListener('input', function(event) {
    const target = event.target;
    if (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA') {
        target.classList.remove('error');
        const errorElement = document.getElementById(target.name + 'Error');
        if (errorElement) {
            errorElement.classList.remove('show');
        }
    }
});

// Handle return date change when borrow date changes
document.getElementById('borrowDate').addEventListener('change', function() {
    const borrowDate = new Date(this.value);
    const returnDateInput = document.getElementById('returnDate');
    
    if (borrowDate) {
        // Set return date to be the same as borrow date initially
        returnDateInput.min = this.value;
        
        // Set max return date to be 30 days after borrow date
        const maxReturnDate = new Date(borrowDate);
        maxReturnDate.setDate(maxReturnDate.getDate() + 30);
        returnDateInput.max = maxReturnDate.toISOString().split('T')[0];
    }
});
