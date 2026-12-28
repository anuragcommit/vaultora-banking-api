import { randomInt } from 'node:crypto';


const generateCustomerId = () => {
    const firstPart = randomInt(1000, 10000);
    const secondPart = randomInt(1000, 10000);

    return `VLT-${firstPart}-${secondPart}`;
}

export { generateCustomerId }