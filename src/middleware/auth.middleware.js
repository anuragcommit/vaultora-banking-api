import jwt from 'jsonwebtoken';

const jwtVerify = async(req, res, next) => {
    try {
        const token = req.cookies?.token;
        if(!token) {
            return res.status(401).json(
                {message: "Please authenticate first"}
            )
        }
        const decodedToken = jwt.verify(token, process.env.JWT_SECRET);
        decodedToken = req.user;

        next();
    } catch (error) {
        
    }
}

export default jwtVerify;