export const calculateOnboardingStep = (profile) => {

    const personalFields = [
        "dateOfBirth",
        "gender",
        "mobileNumber",
        "nationality"
    ];

    const financialFields = [
        "occupation",
        "employmentType",
        "incomeRange",
        profile.requestedVaultoraId ? "requestedVaultoraId" : "vaultoraId"
    ];

    const isPersonalComplete = personalFields.every(
        (field) => Boolean(profile[field])
    );

    const isFinancialComplete = financialFields.every(
        (field) => Boolean(profile[field])
    );

    if (!isPersonalComplete) {
        return 0;
    }

    if (!isFinancialComplete) {
        return 1;
    }

    return 2;
};