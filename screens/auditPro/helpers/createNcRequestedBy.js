export const resolveRequestedBy = (saved, contacts, users) => {
    const id = saved && typeof saved === 'object' ? saved.id : saved;
    if (id == null || id === '' || String(id) === '0') {
        return undefined;
    }

    const matchesId = item => String(item.id) === String(id);
    return contacts.find(matchesId) || (saved?.value ? saved : users.find(matchesId));
};

export const getRequestedByChoices = (contacts, selected) => {
    if (selected?.id != null && !contacts.some(item => item.id === selected.id)) {
        return [...contacts, selected];
    }
    return contacts;
};
