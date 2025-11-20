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





app.use('/app/server/userAPI', UserRouter);

app.use('/app/server/ownerAPI', OwnerRouter);

app.use('/app/server/adminAPI', AdminRouter);

app.use('/app/server/subadminAPI', SubAdminRouter);


app.listen(3001, () => {

    console.log('Server running at http://localhost:3001');

});







