const Product = require('../models/Product');
const Category = require('../models/Category');
const { categorySchema, productSchema } = require('../utils/validators');
const fs = require('fs');
const path = require('path');

class AdminController {

    async getDashboard(req, res) {
        try {
            const productsCount = await Product.countDocuments({ isDeleted: false });
            const categoriesCount = await Category.countDocuments({});
            res.render('admin/dashboard', { productsCount, categoriesCount, title: 'Admin Dashboard' });
        } catch (err) {
            console.error(err);
            res.status(500).send('Server Error');
        }
    }

    async getCategories(req, res) {
        try {
            const categories = await Category.find({});
            res.render('admin/categories/index', { categories, title: 'Manage Categories' });
        } catch (err) {
            console.error(err);
            res.status(500).send('Server Error');
        }
    }

    async getAddCategory(req, res) {
        res.render('admin/categories/add', { title: 'Add Category', errors: null });
    }

    async postAddCategory(req, res) {
        
        const { error } = categorySchema.validate(req.body);
        if (error) {
            return res.render('admin/categories/add', { title: 'Add Category', errors: error.details });
        }
        try {

            const existing = await Category.findOne({ name: req.body.name });
            if (existing) {
                return res.redirect('/admin/categories/add');
            }

            const newCategory = new Category({ name: req.body.name });
            await newCategory.save();

            res.redirect('/admin/categories');
        } catch (err) {
            console.error(err);
            res.redirect('/admin/categories/add');
        }
    }

    async getEditCategory(req, res) {
        try {
            const category = await Category.findById(req.params.id);
            res.render('admin/categories/edit', { category, title: 'Edit Category', errors: null });
        } catch (err) {
            res.status(404).send('Category Not Found');
        }
    }

    async postEditCategory(req, res) {
        const { error } = categorySchema.validate(req.body);
        if (error) {
            const category = await Category.findById(req.params.id);
            return res.render('admin/categories/edit', { category, title: 'Edit Category', errors: error.details });
        }
        try {
            const existing = await Category.findOne({ name: req.body.name, _id: { $ne: req.params.id } });
            if (existing) {
                return res.redirect(`/admin/categories/edit/${req.params.id}`);
            }
            const categoryToUpdate = await Category.findById(req.params.id);
            categoryToUpdate.name = req.body.name;
            await categoryToUpdate.save();

            res.redirect('/admin/categories');
        } catch (err) {
            console.error(err);
            res.redirect(`/admin/categories/edit/${req.params.id}`);
        }
    }

    async deleteCategory(req, res) {
        try {
            await Category.findByIdAndDelete(req.params.id);

            res.redirect('/admin/categories');
        } catch (err) {
            res.status(500).send('Server Error');
        }
    }

    async getProducts(req, res) {
        try {
            const products = await Product.find({ isDeleted: false }).populate('category');
            res.render('admin/products/index', { products, title: 'Manage Products' });
        } catch (err) {
            console.error(err);
            res.status(500).send('Server Error');
        }
    }

    async getAddProduct(req, res) {
        try {
            const categories = await Category.find({});
            res.render('admin/products/add', { categories, title: 'Add Product', errors: null });
        } catch (err) {
            res.status(500).send('Server Error');
        }
    }

    async postAddProduct(req, res) {

        req.body.inStock = req.body.inStock === 'on' || req.body.inStock === 'true' || req.body.inStock === true;

        const { error } = productSchema.validate(req.body);
        const categories = await Category.find({});

        if (error || !req.file) {
            let errors = error ? error.details : [{ message: 'Image is required' }];
            return res.render('admin/products/add', { categories, title: 'Add Product', errors });
        }

        try {
            const newProduct = new Product({
                name: req.body.name,
                category: req.body.category,
                description: req.body.description,
                price: req.body.price,
                inStock: req.body.inStock === 'on' || req.body.inStock === true,
                image: req.file.filename
            });
            await newProduct.save();

            res.redirect('/admin/products');
        } catch (err) {
            console.error(err);
            res.status(500).send('Server Error');
        }
    }

    async getEditProduct(req, res) {
        try {
            const product = await Product.findById(req.params.id);
            const categories = await Category.find({});
            res.render('admin/products/edit', { product, categories, title: 'Edit Product', errors: null });
        } catch (err) {
            res.status(404).send('Product Not Found');
        }
    }

    async postEditProduct(req, res) {

        req.body.inStock = req.body.inStock === 'on' || req.body.inStock === 'true' || req.body.inStock === true;

        const { error } = productSchema.validate(req.body);
        const product = await Product.findById(req.params.id);
        const categories = await Category.find({});

        if (error) {
            return res.render('admin/products/edit', { product, categories, title: 'Edit Product', errors: error.details });
        }

        try {
            product.name = req.body.name;
            product.category = req.body.category;
            product.description = req.body.description;
            product.price = req.body.price;
            product.inStock = req.body.inStock === 'on' || req.body.inStock === true;

            if (req.file) {

                if (product.image && !product.image.startsWith('http')) {
                    const oldImagePath = path.join(__dirname, '../../uploads', product.image);
                    if (fs.existsSync(oldImagePath)) {
                        fs.unlinkSync(oldImagePath);
                    }
                }
                product.image = req.file.filename;
            }

            await product.save();

            res.redirect('/admin/products');
        } catch (err) {
            console.error(err);
            res.status(500).send('Server Error');
        }
    }

    async deleteProduct(req, res) {
        try {
            const product = await Product.findById(req.params.id);
            if (!product) return res.status(404).send('Product Not Found');

            if (product.image && !product.image.startsWith('http')) {
                const imagePath = path.join(__dirname, '../../uploads', product.image);
                if (fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                }
            }

            await Product.findByIdAndUpdate(req.params.id, { isDeleted: true });

            res.redirect('/admin/products');
        } catch (err) {
            console.error(err);
            res.status(500).send('Server Error');
        }
    }

    async clearAllProducts(req, res) {
        try {
            const products = await Product.find({});

            for (const product of products) {
                if (product.image && !product.image.startsWith('http')) {
                    const imagePath = path.join(__dirname, '../../uploads', product.image);
                    if (fs.existsSync(imagePath)) {
                        fs.unlinkSync(imagePath);
                    }
                }
            }

            await Product.deleteMany({});

            res.redirect('/admin/products');
        } catch (err) {
            console.error(err);
            res.redirect('/admin/products');
        }
    }
}

module.exports = new AdminController();