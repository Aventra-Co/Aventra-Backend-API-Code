const express = require('express');

const bodyParser = require('body-parser');

const UserRouter = require('./userAPI/Router/userRouter');

const OwnerRouter = require('./ownerAPI/Router/userRouter');

const AdminRouter = require('./adminAPI/router/router');

const SubAdminRouter = require('./subadminAPI/router/router');

const cors = require('cors');





const app = express();

app.use(cors());



app.use(express.json());

app.use(express.urlencoded({ extended: true }));





app.use('/temp/server/userAPI', UserRouter);

app.use('/temp/server/ownerAPI', OwnerRouter);

app.use('/temp/server/adminAPI', AdminRouter);

app.use('/temp/server/subadminAPI', SubAdminRouter);


app.listen(3001, () => {

    console.log('Server running at http://localhost:3001');

});







